from datetime import datetime
from app import db


class User(db.Model):
	__tablename__ = 'users'

	id = db.Column(db.Integer, primary_key=True)
	email = db.Column(db.String(255), unique=True, nullable=False)
	password_hash = db.Column(db.String(255), nullable=False)
	created_at = db.Column(db.DateTime, default=datetime.utcnow)

	accounts = db.relationship('Account', backref='user', lazy=True)
	chat_sessions = db.relationship('ChatSession', backref='user', lazy=True)


class Account(db.Model):
	__tablename__ = 'accounts'

	id = db.Column(db.Integer, primary_key=True)
	user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
	account_number = db.Column(db.String(32), unique=True, nullable=False)
	account_type = db.Column(db.String(50), nullable=False)  # e.g., Savings, Checking
	balance = db.Column(db.Numeric(12, 2), default=0, nullable=False)
	holder_name = db.Column(db.String(100))
	holder_phone = db.Column(db.String(20))
	holder_email = db.Column(db.String(255))
	created_at = db.Column(db.DateTime, default=datetime.utcnow)

	transactions = db.relationship('Transaction', backref='account', lazy=True)


class Transaction(db.Model):
	__tablename__ = 'transactions'

	id = db.Column(db.Integer, primary_key=True)
	account_id = db.Column(db.Integer, db.ForeignKey('accounts.id'), nullable=False)
	amount = db.Column(db.Numeric(12, 2), nullable=False)
	type = db.Column(db.String(20), nullable=False)  # 'DEPOSIT' (future: 'WITHDRAW')
	description = db.Column(db.String(255))
	created_at = db.Column(db.DateTime, default=datetime.utcnow)


class ChatSession(db.Model):
	__tablename__ = 'chat_sessions'

	id = db.Column(db.Integer, primary_key=True)
	user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
	created_at = db.Column(db.DateTime, default=datetime.utcnow)

	messages = db.relationship('ChatMessage', backref='session', lazy=True, cascade='all, delete-orphan')


class ChatMessage(db.Model):
	__tablename__ = 'chat_messages'

	id = db.Column(db.Integer, primary_key=True)
	session_id = db.Column(db.Integer, db.ForeignKey('chat_sessions.id'), nullable=False)
	role = db.Column(db.String(20), nullable=False)  # 'user' or 'assistant'
	text = db.Column(db.Text, nullable=False)
	created_at = db.Column(db.DateTime, default=datetime.utcnow)
