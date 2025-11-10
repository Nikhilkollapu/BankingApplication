import os
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

load_dotenv()

db = SQLAlchemy()


def create_app():
	app = Flask(__name__)

	app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev')
	app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL')
	app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

	cors_origins = os.environ.get('CORS_ORIGINS', 'http://localhost:5173')
	CORS(app, resources={r"/api/*": {"origins": cors_origins}}, supports_credentials=True)

	db.init_app(app)

	from auth import auth_bp
	from accounts import accounts_bp
	from transactions import transactions_bp
	from chat_ai import chat_ai_bp
	app.register_blueprint(auth_bp, url_prefix='/api')
	app.register_blueprint(accounts_bp, url_prefix='/api')
	app.register_blueprint(transactions_bp, url_prefix='/api')
	app.register_blueprint(chat_ai_bp, url_prefix='/api')

	@app.get('/api/health')
	def health():
		return {'status': 'ok'}

	return app


app = create_app()
