import os
import json
from dotenv import load_dotenv
load_dotenv()
from datetime import datetime, timedelta
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from models import db, User, Complaint, Update, Vote

app = Flask(__name__)
CORS(app)

# Configuration
# For hackathon simplicity, we assume MySQL is running on localhost with root:root or similar.
# If connection fails, it will fall back to SQLite for robust demo readiness.
import pymysql
try:
    connection = pymysql.connect(host='localhost', user='root', password='')
    connection.close()
    app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:@localhost/grievance_db'
except:
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///grievance.db'


app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY')

if not app.config['JWT_SECRET_KEY']:
    raise RuntimeError("JWT_SECRET_KEY is missing. Please configure it in the .env file.")
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(__file__), 'uploads')

# Ensure upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

db.init_app(app)
jwt = JWTManager(app)

# AI Mock Logic
def categorize_complaint(text):
    text = text.lower()
    if any(word in text for word in ['pothole', 'road', 'street', 'crack']):
        return 'Road', 'High'
    elif any(word in text for word in ['garbage', 'trash', 'waste', 'bin']):
        return 'Sanitation', 'Medium'
    elif any(word in text for word in ['water', 'pipe', 'leak', 'drain']):
        return 'Water supply', 'High'
    elif any(word in text for word in ['light', 'electricity', 'power']):
        return 'Electricity', 'Medium'
    return 'Other', 'Low'

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.before_request
def auto_cleanup_resolved_complaints():
    try:
        threshold = datetime.utcnow() - timedelta(days=30)
        old_resolved = Complaint.query.filter(Complaint.status == 'Resolved', Complaint.updated_at < threshold).all()
        for c in old_resolved:
            Update.query.filter_by(complaint_id=c.id).delete()
            Vote.query.filter_by(complaint_id=c.id).delete()
            db.session.delete(c)
        if old_resolved:
            db.session.commit()
    except Exception as e:
        print(f"Cleanup error: {e}")

# AUTHENTICATION ROUTES
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    if User.query.filter_by(email=data.get('email')).first():
        return jsonify({'message': 'Email already registered'}), 400

    new_user = User(
        name=data.get('name'),
        email=data.get('email'),
        password_hash=generate_password_hash(data.get('password')),
        role=data.get('role', 'user')
    )
    db.session.add(new_user)
    db.session.commit()

    return jsonify({'message': 'User registered successfully'}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(email=data.get('email')).first()

    if user and check_password_hash(user.password_hash, data.get('password')):
        access_token = create_access_token(identity=json.dumps({'id': user.id, 'role': user.role, 'name': user.name}))
        return jsonify({'token': access_token, 'role': user.role, 'name': user.name, 'id': user.id}), 200

    return jsonify({'message': 'Invalid credentials'}), 401

# COMPLAINTS ROUTES
@app.route('/api/complaints', methods=['POST'])
@jwt_required()
def create_complaint():
    current_user = json.loads(get_jwt_identity())
    if current_user['role'] != 'user':
        return jsonify({'message': 'Only users can submit complaints'}), 403

    title = request.form.get('title')
    description = request.form.get('description')
    location_lat = request.form.get('location_lat')
    location_lng = request.form.get('location_lng')

    # Handle Image Upload (Required)
    if 'image' not in request.files or request.files['image'].filename == '':
        return jsonify({'message': 'Image is required to submit a complaint'}), 400

    file = request.files['image']
    filename = secure_filename(file.filename)
    file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
    image_url = f'/uploads/{filename}'

    # AI Categorization
    category, priority = categorize_complaint(title + " " + description)

    new_complaint = Complaint(
        title=title,
        description=description,
        category=category,
        priority=priority,
        location_lat=float(location_lat) if location_lat else None,
        location_lng=float(location_lng) if location_lng else None,
        image_url=image_url,
        created_by=current_user['id']
    )

    db.session.add(new_complaint)
    db.session.commit()

    # Initial Update Record
    update = Update(complaint_id=new_complaint.id, status='Submitted', comment='Complaint received and categorized by AI.')
    db.session.add(update)
    db.session.commit()

    return jsonify({'message': 'Complaint submitted', 'id': new_complaint.id}), 201

@app.route('/api/complaints', methods=['GET'])
@jwt_required()
def get_complaints():
    current_user = json.loads(get_jwt_identity())
    role = current_user['role']

    if role == 'user':
        # Return nearby or all for now (hackathon)
        complaints = Complaint.query.all()
    elif role == 'worker':
        complaints = Complaint.query.filter_by(assigned_to=current_user['id']).all()
    else: # admin
        complaints = Complaint.query.all()

    result = []
    for c in complaints:
        resolved_update = Update.query.filter_by(complaint_id=c.id, status='Resolved').first()
        result.append({
            'id': c.id,
            'title': c.title,
            'description': c.description,
            'category': c.category,
            'priority': c.priority,
            'status': c.status,
            'location_lat': c.location_lat,
            'location_lng': c.location_lng,
            'image_url': c.image_url,
            'resolved_image_url': resolved_update.image_url if resolved_update else None,
            'created_at': c.created_at.isoformat() + 'Z' if c.created_at else None,
            'upvotes': Vote.query.filter_by(complaint_id=c.id).count(),
            'assigned_to': c.assigned_to,
            'assigned_to_name': c.assignee.name if c.assignee else None,
            'created_by': c.created_by,
            'rating': c.rating,
            'resolved_at': c.resolved_at.isoformat() + 'Z' if c.resolved_at else None
        })

    return jsonify(result), 200

@app.route('/api/complaints/<int:id>', methods=['GET'])
@jwt_required()
def get_complaint(id):
    c = Complaint.query.get_or_404(id)
    updates = Update.query.filter_by(complaint_id=id).order_by(Update.timestamp.desc()).all()
    updates_data = [{'status': u.status, 'comment': u.comment, 'image_url': u.image_url, 'timestamp': u.timestamp} for u in updates]

    return jsonify({
        'id': c.id,
        'title': c.title,
        'description': c.description,
        'category': c.category,
        'priority': c.priority,
        'status': c.status,
        'location_lat': c.location_lat,
        'location_lng': c.location_lng,
        'image_url': c.image_url,
        'created_at': c.created_at.isoformat() + 'Z' if c.created_at else None,
        'upvotes': Vote.query.filter_by(complaint_id=c.id).count(),
        'updates': updates_data,
        'assigned_to': c.assigned_to,
        'rating': c.rating,
        'resolved_at': c.resolved_at.isoformat() + 'Z' if c.resolved_at else None
    }), 200

@app.route('/api/complaints/<int:id>', methods=['PUT'])
@jwt_required()
def update_complaint(id):
    current_user = json.loads(get_jwt_identity())
    c = Complaint.query.get_or_404(id)

    if current_user['role'] == 'admin':
        # Admin can assign
        data = request.json
        if data and 'assigned_to' in data:
            c.assigned_to = data['assigned_to']
            c.status = 'In Progress'
            db.session.add(Update(complaint_id=c.id, status='In Progress', comment=f'Assigned to worker ID {c.assigned_to}'))

    elif current_user['role'] == 'worker':
        if c.assigned_to != current_user['id']:
            return jsonify({'message': 'Unauthorized'}), 403

        status = request.form.get('status')
        comment = request.form.get('comment')

        image_url = None
        if 'image' in request.files:
            file = request.files['image']
            if file.filename != '':
                filename = secure_filename(file.filename)
                file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
                image_url = f'/uploads/{filename}'

        if status:
            c.status = status
            if status == 'Resolved' and not c.resolved_at:
                c.resolved_at = datetime.utcnow()
        db.session.add(Update(complaint_id=c.id, status=c.status, comment=comment, image_url=image_url))

    db.session.commit()
    return jsonify({'message': 'Complaint updated successfully'}), 200

@app.route('/api/complaints/<int:id>/vote', methods=['POST'])
@jwt_required()
def vote_complaint(id):
    current_user = json.loads(get_jwt_identity())
    if current_user['role'] != 'user':
        return jsonify({'message': 'Only users can vote'}), 403

    existing_vote = Vote.query.filter_by(complaint_id=id, user_id=current_user['id']).first()
    if existing_vote:
        db.session.delete(existing_vote)
        db.session.commit()
        return jsonify({'message': 'Vote removed'}), 200

    new_vote = Vote(complaint_id=id, user_id=current_user['id'])
    db.session.add(new_vote)
    db.session.commit()
    return jsonify({'message': 'Vote added'}), 201

@app.route('/api/complaints/<int:id>/rate', methods=['POST'])
@jwt_required()
def rate_complaint(id):
    current_user = json.loads(get_jwt_identity())
    c = Complaint.query.get_or_404(id)
    if current_user['role'] != 'admin' and current_user['id'] != c.created_by:
        return jsonify({'message': 'Unauthorized'}), 403

    rating = request.json.get('rating')
    if rating and 1 <= int(rating) <= 5:
        c.rating = int(rating)
        db.session.commit()
        return jsonify({'message': 'Rating submitted successfully'}), 200
    return jsonify({'message': 'Invalid rating'}), 400

@app.route('/api/complaints/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_complaint(id):
    current_user = json.loads(get_jwt_identity())
    c = Complaint.query.get_or_404(id)

    if current_user['role'] == 'admin' or current_user['id'] == c.created_by:
        Update.query.filter_by(complaint_id=c.id).delete()
        Vote.query.filter_by(complaint_id=c.id).delete()
        db.session.delete(c)
        db.session.commit()
        return jsonify({'message': 'Complaint deleted successfully'}), 200

    return jsonify({'message': 'Unauthorized to delete this complaint'}), 403

# ADMIN ROUTES
@app.route('/api/admin/analytics', methods=['GET'])
@jwt_required()
def get_analytics():
    current_user = json.loads(get_jwt_identity())
    if current_user['role'] != 'admin':
        return jsonify({'message': 'Unauthorized'}), 403

    total = Complaint.query.count()
    pending = Complaint.query.filter(Complaint.status.in_(['Submitted', 'Verified', 'In Progress'])).count()
    resolved = Complaint.query.filter_by(status='Resolved').count()

    # Delayed SLA logic (assuming 3 days)
    # This is a simplified mock for the hackathon

    workers = User.query.filter_by(role='worker').all()
    workers_data = [{'id': w.id, 'name': w.name} for w in workers]

    return jsonify({
        'total': total,
        'pending': pending,
        'resolved': resolved,
        'workers': workers_data
    }), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
