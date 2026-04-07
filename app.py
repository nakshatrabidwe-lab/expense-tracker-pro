from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from datetime import datetime
import os

app = Flask(__name__)
CORS(app)

# Database Configuration
# For local development, you can use sqlite: 'sqlite:///expenses.db'
# For PostgreSQL: 'postgresql://username:password@localhost/dbname'
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'sqlite:///expenses.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# --- Models ---

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    first_name = db.Column(db.String(100))
    last_name = db.Column(db.String(100))
    expenses = db.relationship('Expense', backref='user', lazy=True)

class Category(db.Model):
    __tablename__ = 'categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    color_code = db.Column(db.String(7))

class Expense(db.Model):
    __tablename__ = 'expenses'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey('categories.id'))
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    date = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    description = db.Column(db.Text)

# Create tables
with app.app_context():
    db.create_all()

# --- Routes ---

@app.route('/api/expenses', methods=['POST'])
def add_expense():
    data = request.json
    try:
        new_expense = Expense(
            user_id=data['user_id'],
            category_id=data.get('category_id'),
            amount=data['amount'],
            date=datetime.strptime(data['date'], '%Y-%m-%d').date() if data.get('date') else datetime.utcnow().date(),
            description=data.get('description')
        )
        db.session.add(new_expense)
        db.session.commit()
        return jsonify({"message": "Expense added successfully", "id": new_expense.id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/api/expenses/<int:user_id>', methods=['GET'])
def get_user_expenses(user_id):
    expenses = Expense.query.filter_by(user_id=user_id).order_by(Expense.date.desc()).all()
    output = []
    for exp in expenses:
        output.append({
            "id": exp.id,
            "amount": float(exp.amount),
            "date": exp.date.strftime('%Y-%m-%d'),
            "description": exp.description,
            "category_id": exp.category_id
        })
    return jsonify(output)

@app.route('/api/expenses/<int:expense_id>', methods=['DELETE'])
def delete_expense(expense_id):
    expense = Expense.query.get_or_404(expense_id)
    db.session.delete(expense)
    db.session.commit()
    return jsonify({"message": "Expense deleted successfully"})

@app.route('/api/spending-by-category/<int:user_id>', methods=['GET'])
def get_spending_by_category(user_id):
    # Join Expense and Category to get names
    results = db.session.query(
        Category.name, 
        db.func.sum(Expense.amount)
    ).join(Expense, Category.id == Expense.category_id)\
     .filter(Expense.user_id == user_id)\
     .group_by(Category.name).all()
    
    output = {name: float(total) for name, total in results}
    return jsonify(output)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
