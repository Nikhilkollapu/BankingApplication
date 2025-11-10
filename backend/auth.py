import os
import bcrypt
from flask import Blueprint, jsonify, request
from sqlalchemy.exc import IntegrityError
from app import db
from models import User

auth_bp = Blueprint('auth', __name__)


@auth_bp.post('/signup')
def signup():
	data = request.get_json(silent=True) or {}
	email = (data.get('email') or '').strip().lower()
	password = data.get('password') or ''
	if not email or not password:
		return jsonify({'error': 'Email and password are required'}), 400

	password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
	user = User(email=email, password_hash=password_hash)
	try:
		db.session.add(user)
		db.session.commit()
		return jsonify({'message': 'User created'}), 201
	except IntegrityError:
		db.session.rollback()
		return jsonify({'error': 'Email already exists'}), 409


@auth_bp.post('/login')
def login():
	data = request.get_json(silent=True) or {}
	email = (data.get('email') or '').strip().lower()
	password = data.get('password') or ''
	if not email or not password:
		return jsonify({'error': 'Email and password are required'}), 400

	user = User.query.filter_by(email=email).first()
	if not user:
		return jsonify({'error': 'Invalid credentials'}), 401

	if not bcrypt.checkpw(password.encode('utf-8'), user.password_hash.encode('utf-8')):
		return jsonify({'error': 'Invalid credentials'}), 401

	# Simple tokenless session (frontend stores a flag/JWT can be added later)
	return jsonify({'message': 'Login successful'}), 200
