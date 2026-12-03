from app import app, db
from models import User
from werkzeug.security import generate_password_hash
import pymysql

# Attempt to create database if it doesn't exist (only for MySQL)
try:
    connection = pymysql.connect(host='localhost', user='root', password='')
    cursor = connection.cursor()
    cursor.execute("CREATE DATABASE IF NOT EXISTS grievance_db")
    connection.commit()
    cursor.close()
    connection.close()
    print("Database grievance_db ensured.")
except Exception as e:
    print(f"MySQL setup skipped or failed: {e}. Assuming SQLite fallback.")

with app.app_context():
    db.create_all()

    # Create some default users
    if not User.query.filter_by(email='admin@test.com').first():
        admin = User(name='Admin Boss', email='admin@test.com', password_hash=generate_password_hash('password'), role='admin')
        db.session.add(admin)

    if not User.query.filter_by(email='worker1@test.com').first():
        worker = User(name='John Worker', email='worker1@test.com', password_hash=generate_password_hash('password'), role='worker')
        db.session.add(worker)

    if not User.query.filter_by(email='user1@test.com').first():
        user = User(name='Citizen Jane', email='user1@test.com', password_hash=generate_password_hash('password'), role='user')
        db.session.add(user)

    db.session.commit()
    print("Database tables and default users created!")
