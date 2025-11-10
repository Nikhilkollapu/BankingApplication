from flask import Blueprint, jsonify, request
from sqlalchemy.exc import IntegrityError
from app import db
from models import User, Account

accounts_bp = Blueprint('accounts', __name__)


def _find_user_by_email(email: str):
	return User.query.filter_by(email=email.lower()).first()


@accounts_bp.get('/accounts')
def list_accounts():
	email = request.args.get('email', '').strip().lower()
	if not email:
		return jsonify({'error': 'email is required'}), 400
	user = _find_user_by_email(email)
	if not user:
		return jsonify({'error': 'user not found'}), 404
	items = [
		{
			'id': a.id,
			'account_number': a.account_number,
			'account_type': a.account_type,
			'balance': float(a.balance),
			'holder_name': a.holder_name,
			'holder_phone': a.holder_phone,
			'holder_email': a.holder_email,
			'created_at': a.created_at.isoformat(),
		}
		for a in user.accounts
	]
	return jsonify({'accounts': items})


@accounts_bp.post('/accounts')
def create_account():
	data = request.get_json(silent=True) or {}
	email = (data.get('email') or '').strip().lower()
	account_type = (data.get('account_type') or '').strip() or 'Savings'
	initial_deposit = data.get('initial_deposit') or 0
	holder_name = (data.get('holder_name') or '').strip() or None
	holder_phone = (data.get('holder_phone') or '').strip() or None
	holder_email = (data.get('holder_email') or '').strip() or email
	if not email:
		return jsonify({'error': 'email is required'}), 400
	user = _find_user_by_email(email)
	if not user:
		return jsonify({'error': 'user not found'}), 404

	# naive account number generator (demo only)
	import random
	account_number = str(random.randint(10_000_000, 99_999_999))
	acct = Account(
		user_id=user.id,
		account_number=account_number,
		account_type=account_type,
		balance=initial_deposit,
		holder_name=holder_name,
		holder_phone=holder_phone,
		holder_email=holder_email,
	)
	try:
		db.session.add(acct)
		db.session.commit()
		return jsonify({'message': 'Account created', 'id': acct.id, 'account_number': account_number}), 201
	except IntegrityError:
		db.session.rollback()
		return jsonify({'error': 'duplicate account number, try again'}), 409
