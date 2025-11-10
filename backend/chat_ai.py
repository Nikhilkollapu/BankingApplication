import os
from flask import Blueprint, jsonify, request
from sqlalchemy.exc import IntegrityError
from sqlalchemy import desc
from werkzeug.utils import secure_filename
from app import db
from models import User, ChatSession, ChatMessage, Account, Transaction

chat_ai_bp = Blueprint('chat_ai', __name__)

BANKING_KEYWORDS = [
	'account','balance','transaction','transactions','deposit','withdraw','withdrawal','statement','card','loan','cheque','check','interest','savings','checking','transfer','payment','fraud','dispute','kyc','ifsc','upi','bank'
]


def _get_or_create_session(user):
	session = ChatSession.query.filter_by(user_id=user.id).order_by(ChatSession.created_at.desc()).first()
	if session is None:
		session = ChatSession(user_id=user.id)
		db.session.add(session)
		db.session.commit()
	return session


@chat_ai_bp.get('/chat/history')
def history():
	email = (request.args.get('email') or '').strip().lower()
	if not email:
		return jsonify({'error': 'email is required'}), 400
	user = User.query.filter_by(email=email).first()
	if not user:
		return jsonify({'messages': []})
	session = _get_or_create_session(user)
	msgs = ChatMessage.query.filter_by(session_id=session.id).order_by(ChatMessage.created_at.asc()).all()
	return jsonify({'messages': [
		{'id': m.id, 'role': m.role, 'text': m.text, 'created_at': m.created_at.isoformat()}
		for m in msgs
	]})


@chat_ai_bp.post('/chat')
def chat():
	data = request.get_json(silent=True) or {}
	email = (data.get('email') or '').strip().lower()
	message = (data.get('message') or '').strip()
	if not email or not message:
		return jsonify({'error': 'email and message are required'}), 400

	user = User.query.filter_by(email=email).first()
	if not user:
		return jsonify({'error': 'user not found'}), 404
	session = _get_or_create_session(user)

	# Persist user message
	user_msg = ChatMessage(session_id=session.id, role='user', text=message)
	db.session.add(user_msg)
	db.session.commit()

	lower_msg = message.lower()

	# Summarization intent (email/report) - allow even if non-banking
	if any(word in lower_msg for word in ['summarize', 'summary', 'email', 'report']):
		try:
			import google.generativeai as genai  # type: ignore
		except Exception as e:
			return jsonify({'error': 'gemini sdk not installed', 'detail': str(e)}), 500
		api_key = os.environ.get('GEMINI_API_KEY')
		if not api_key:
			return jsonify({'error': 'GEMINI_API_KEY not configured'}), 500
		genai.configure(api_key=api_key)
		model_name = os.environ.get('GEMINI_MODEL', 'models/gemini-2.5-flash')
		model = genai.GenerativeModel(model_name)

		guidance = (
			"Summarize the following email/report for a banking support workflow. "
			"Return concise bullet points (one per line) highlighting: issue, date/time, amounts/currency, involved parties, and any promised remediation. "
			"Avoid generic chit-chat."
		)
		resp = model.generate_content([guidance, message])
		reply_text = (resp.text or '').strip()
		ai_msg = ChatMessage(session_id=session.id, role='assistant', text=reply_text)
		db.session.add(ai_msg)
		db.session.commit()
		return jsonify({'reply': reply_text})

	# Account details intent (includes balance + holder info)
	if any(word in lower_msg for word in ['account details', 'account information', 'account info', 'my account']):
		accts = Account.query.filter_by(user_id=user.id).all()
		if not accts:
			reply_text = 'You have no accounts on file yet.'
		else:
			lines = []
			for a in accts:
				details = f"**Account Number:** #{a.account_number}\n**Account Type:** {a.account_type}\n**Current Balance:** ₹{float(a.balance):,.2f}"
				if a.holder_name:
					details += f"\n**Holder Name:** {a.holder_name}"
				if a.holder_phone:
					details += f"\n**Holder Phone:** {a.holder_phone}"
				if a.holder_email:
					details += f"\n**Holder Email:** {a.holder_email}"
				lines.append(details)
			reply_text = 'Account details:\n\n' + '\n\n'.join([f"Account {i+1}:\n{l}" for i, l in enumerate(lines)])
		ai_msg = ChatMessage(session_id=session.id, role='assistant', text=reply_text)
		db.session.add(ai_msg)
		db.session.commit()
		return jsonify({'reply': reply_text})

	# Balance intent shortcut
	if 'balance' in lower_msg:
		accts = Account.query.filter_by(user_id=user.id).all()
		if not accts:
			reply_text = 'You have no accounts on file yet.'
		else:
			lines = [f"Account #{a.account_number} ({a.account_type}): ₹{float(a.balance):,.2f}" for a in accts]
			reply_text = 'Current balances:\n' + '\n'.join(lines)
		ai_msg = ChatMessage(session_id=session.id, role='assistant', text=reply_text)
		db.session.add(ai_msg)
		db.session.commit()
		return jsonify({'reply': reply_text})

	# Recent transactions intent - query real DB data
	if any(word in lower_msg for word in ['transaction', 'transactions', 'recent', 'statement', 'history']):
		accts = Account.query.filter_by(user_id=user.id).all()
		if not accts:
			reply_text = 'You have no accounts on file yet.'
		else:
			acct_ids = [a.id for a in accts]
			txns = Transaction.query.filter(Transaction.account_id.in_(acct_ids)).order_by(desc(Transaction.created_at)).limit(10).all()
			if not txns:
				reply_text = 'You have no transactions yet.'
			else:
				lines = []
				for t in txns:
					acct = next((a for a in accts if a.id == t.account_id), None)
					acct_num = acct.account_number if acct else 'N/A'
					date_str = t.created_at.strftime('%b %d, %Y')
					lines.append(f"**{date_str}:** {t.type} to Account #{acct_num} - ₹{float(t.amount):,.2f}" + (f" ({t.description})" if t.description else ""))
				reply_text = 'Recent transactions:\n' + '\n'.join(lines)
		ai_msg = ChatMessage(session_id=session.id, role='assistant', text=reply_text)
		db.session.add(ai_msg)
		db.session.commit()
		return jsonify({'reply': reply_text})

	# Guard: If no banking keywords, refuse
	if not any(k in lower_msg for k in BANKING_KEYWORDS):
		reply_text = "I can’t respond to general questions. I’m a banking assistant. You can ask me about balances, recent transactions, deposits, or related banking topics."
		ai_msg = ChatMessage(session_id=session.id, role='assistant', text=reply_text)
		db.session.add(ai_msg)
		db.session.commit()
		return jsonify({'reply': reply_text})

	# Import Gemini SDK on demand
	try:
		import google.generativeai as genai  # type: ignore
	except Exception as e:
		return jsonify({'error': 'gemini sdk not installed', 'detail': str(e)}), 500

	api_key = os.environ.get('GEMINI_API_KEY')
	if not api_key:
		return jsonify({'error': 'GEMINI_API_KEY not configured'}), 500
	genai.configure(api_key=api_key)

	model_name = os.environ.get('GEMINI_MODEL', 'models/gemini-2.5-flash')
	
	# Get real account data for context
	accts = Account.query.filter_by(user_id=user.id).all()
	acct_info = []
	for a in accts:
		info = f"Account #{a.account_number} ({a.account_type}): ₹{float(a.balance):,.2f}"
		if a.holder_name:
			info += f", Holder: {a.holder_name}"
		if a.holder_phone:
			info += f", Phone: {a.holder_phone}"
		if a.holder_email:
			info += f", Email: {a.holder_email}"
		acct_info.append(info)
	real_data_context = "User's actual accounts: " + "; ".join(acct_info) if acct_info else "User has no accounts yet."
	
	system_prompt = f"""You are a banking assistant. IMPORTANT: Only provide information about the user's REAL data from the database. Never invent or hallucinate transactions, balances, or account details that don't exist. {real_data_context}

If asked about transactions, balances, or account details that you don't have real data for, say you don't have that information rather than making it up.
"""
	
	model = genai.GenerativeModel(model_name)

	# Build history for context
	history_msgs = ChatMessage.query.filter_by(session_id=session.id).order_by(ChatMessage.created_at.asc()).all()
	parts = [{'role': 'user', 'parts': [system_prompt]}]
	for m in history_msgs:
		parts.append({'role': 'user' if m.role == 'user' else 'model', 'parts': [m.text]})

	resp = model.generate_content(parts + [{'role': 'user', 'parts': [message]}])
	reply_text = resp.text or ''

	# Persist assistant reply
	ai_msg = ChatMessage(session_id=session.id, role='assistant', text=reply_text)
	db.session.add(ai_msg)
	db.session.commit()

	return jsonify({'reply': reply_text})


@chat_ai_bp.post('/ai/ocr')
def ocr_upload():
	# Validate user via email parameter (header or form)
	email = (request.form.get('email') or '').strip().lower()
	if not email:
		return jsonify({'error': 'email is required'}), 400
	user = User.query.filter_by(email=email).first()
	if not user:
		return jsonify({'error': 'user not found'}), 404

	if 'file' not in request.files:
		return jsonify({'error': 'file is required'}), 400
	file = request.files['file']
	if file.filename == '':
		return jsonify({'error': 'empty filename'}), 400

	filename = secure_filename(file.filename)
	# Save to temp
	tmp_dir = os.path.join(os.getcwd(), 'tmp_uploads')
	os.makedirs(tmp_dir, exist_ok=True)
	path = os.path.join(tmp_dir, filename)
	file.save(path)

	# Call Gemini for OCR/extraction
	try:
		import google.generativeai as genai  # type: ignore
	except Exception as e:
		os.remove(path)
		return jsonify({'error': 'gemini sdk not installed', 'detail': str(e)}), 500
	api_key = os.environ.get('GEMINI_API_KEY')
	if not api_key:
		os.remove(path)
		return jsonify({'error': 'GEMINI_API_KEY not configured'}), 500
	genai.configure(api_key=api_key)

	model_name = os.environ.get('GEMINI_MODEL', 'models/gemini-2.5-flash')
	model = genai.GenerativeModel(model_name)

	try:
		uploaded = genai.upload_file(path)
		prompt = (
			"You are an OCR and information extraction assistant for banking. "
			"If it's a cheque, extract sender, receiver, amount, date. If it's a document/PDF or ID card, summarize and extract key fields like names, dates, parties, identifiers. "
			"CRITICAL: Output ONLY a single bullet list with key-value lines (one per line). Do NOT include any JSON, code blocks, or duplicated content."
		)
		resp = model.generate_content([prompt, uploaded])
		text = resp.text or ''
		# Sanitize: remove any code-fenced blocks to avoid duplicate JSON/code
		try:
			import re
			text = re.sub(r"```[\s\S]*?```", "", text).strip()
		except Exception:
			pass
	finally:
		# cleanup temp file
		try:
			os.remove(path)
		except Exception:
			pass

	return jsonify({'result': text})
