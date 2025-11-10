from flask import Blueprint, jsonify, request
from sqlalchemy import desc
from sqlalchemy.exc import IntegrityError
from decimal import Decimal
from app import db
from models import User, Account, Transaction

transactions_bp = Blueprint('transactions', __name__)


def _find_user_by_email(email: str):
	return User.query.filter_by(email=email.lower()).first()


@transactions_bp.get('/transactions')
def list_transactions():
	email = request.args.get('email', '').strip().lower()
	if not email:
		return jsonify({'error': 'email is required'}), 400
	user = _find_user_by_email(email)
	if not user:
		return jsonify({'error': 'user not found'}), 404
	# get all transactions across user's accounts
	acct_ids = [a.id for a in user.accounts]
	items = Transaction.query.filter(Transaction.account_id.in_(acct_ids)).order_by(desc(Transaction.created_at)).limit(100).all()
	return jsonify({'transactions': [
		{
			'id': t.id,
			'account_id': t.account_id,
			'amount': float(t.amount),
			'type': t.type,
			'description': t.description,
			'created_at': t.created_at.isoformat(),
		}
		for t in items
	]})


@transactions_bp.post('/transactions/deposit')
def deposit():
	data = request.get_json(silent=True) or {}
	email = (data.get('email') or '').strip().lower()
	account_id = data.get('account_id')
	amount = data.get('amount')
	description = (data.get('description') or '').strip() or 'Deposit'
	if not email or not account_id or amount is None:
		return jsonify({'error': 'email, account_id and amount are required'}), 400
	try:
		amount_dec = Decimal(str(amount))
	except Exception:
		return jsonify({'error': 'invalid amount'}), 400
	if amount_dec <= Decimal('0'):
		return jsonify({'error': 'amount must be positive'}), 400
	user = _find_user_by_email(email)
	if not user:
		return jsonify({'error': 'user not found'}), 404
	acct = Account.query.filter_by(id=account_id, user_id=user.id).first()
	if not acct:
		return jsonify({'error': 'account not found'}), 404

	acct.balance = (acct.balance or Decimal('0')) + amount_dec
	t = Transaction(account_id=acct.id, amount=amount_dec, type='DEPOSIT', description=description)
	try:
		db.session.add(t)
		db.session.add(acct)
		db.session.commit()
		return jsonify({'message': 'Deposit successful', 'balance': float(acct.balance)}), 200
	except IntegrityError:
		db.session.rollback()
		return jsonify({'error': 'deposit failed'}), 500
