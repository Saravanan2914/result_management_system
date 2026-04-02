from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from PIL import Image
import pytesseract
import io
import uuid

app = Flask(__name__)
CORS(app)

# MongoDB Setup (Connects to standard local MongoDB port)
try:
    client = MongoClient('mongodb://localhost:27017/')
    db = client['result_management']
    faculty_collection = db['faculty']
    students_collection = db['students']
    results_collection = db['results']
except Exception as e:
    print("MongoDB Connection Error:", e)

# ----------------- OCR ROUTE -----------------
@app.route('/extract', methods=['POST'])
def extract_text():
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No image selected'}), 400

    try:
        image = Image.open(file.stream)
        text = pytesseract.image_to_string(image)
        return jsonify({'success': True, 'text': text.strip()})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ----------------- FACULTY ROUTES -----------------
@app.route('/api/faculty', methods=['GET'])
def get_faculty():
    faculty = list(faculty_collection.find({}, {'_id': 0}))
    return jsonify(faculty)

@app.route('/api/faculty', methods=['POST'])
def add_faculty():
    data = request.json
    if not data or 'username' not in data:
        return jsonify({'error': 'Invalid data'}), 400
    if 'id' not in data:
        # Convert numeric ID or generate one
        data['id'] = data.get('id', str(uuid.uuid4()))
    faculty_collection.insert_one(data)
    data.pop('_id', None)
    return jsonify(data), 201

@app.route('/api/faculty/<faculty_id>', methods=['DELETE'])
def delete_faculty(faculty_id):
    # Try integer match if it fails as string since localStorage uses numeric Date.now() IDs usually
    res = faculty_collection.delete_one({'id': faculty_id})
    if res.deleted_count == 0 and faculty_id.isdigit():
        faculty_collection.delete_one({'id': int(faculty_id)})
    return jsonify({'success': True})

@app.route('/api/faculty/login', methods=['POST'])
def faculty_login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    user = faculty_collection.find_one({'username': username, 'password': password}, {'_id': 0})
    if user:
        return jsonify(user)
    return jsonify({'error': 'Invalid credentials'}), 401

# ----------------- STUDENT ROUTES -----------------
@app.route('/api/students', methods=['GET'])
def get_students():
    students = list(students_collection.find({}, {'_id': 0}))
    return jsonify(students)

@app.route('/api/students', methods=['POST'])
def add_student():
    data = request.json
    if not data or 'username' not in data:
        return jsonify({'error': 'Invalid data'}), 400
    if 'id' not in data:
        data['id'] = data.get('id', str(uuid.uuid4()))
    students_collection.insert_one(data)
    data.pop('_id', None)
    return jsonify(data), 201

@app.route('/api/students/<student_id>', methods=['DELETE'])
def delete_student(student_id):
    res = students_collection.delete_one({'id': student_id})
    if res.deleted_count == 0 and student_id.isdigit():
        students_collection.delete_one({'id': int(student_id)})
    return jsonify({'success': True})

@app.route('/api/students/login', methods=['POST'])
def student_login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    user = students_collection.find_one({'username': username, 'password': password}, {'_id': 0})
    if user:
        results = list(results_collection.find({'student_id': user['id']}, {'_id': 0}))
        user['results'] = results
        return jsonify(user)
    return jsonify({'error': 'Invalid credentials'}), 401

# ----------------- RESULTS ROUTES -----------------
@app.route('/api/results', methods=['GET'])
def get_results():
    results = list(results_collection.find({}, {'_id': 0}))
    return jsonify(results)

@app.route('/api/results', methods=['POST'])
def add_result():
    data = request.json
    if 'id' not in data:
        data['id'] = str(uuid.uuid4())
    results_collection.insert_one(data)
    data.pop('_id', None)
    return jsonify(data), 201

if __name__ == '__main__':
    app.run(debug=True, port=5000)
