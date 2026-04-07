/**
 * Expense Tracker Frontend Logic
 * Connects to the Flask backend (app.py)
 */

const API_BASE_URL = 'http://localhost:5000/api'; // Change to your Flask server URL
const USER_ID = 1; // Hardcoded for demo purposes

/**
 * Fetch all expenses and update the UI
 */
let spendingChart = null;

/**
 * Fetch category-wise spending and render Chart.js Pie Chart
 */
async function updateSpendingChart() {
    try {
        const response = await fetch(`${API_BASE_URL}/spending-by-category/${USER_ID}`);
        if (!response.ok) throw new Error('Failed to fetch spending data');
        
        const data = await response.json();
        const labels = Object.keys(data);
        const values = Object.values(data);

        const ctx = document.getElementById('spending-chart').getContext('2d');
        
        // Destroy existing chart if it exists to prevent overlap
        if (spendingChart) {
            spendingChart.destroy();
        }

        spendingChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Spending by Category',
                    data: values,
                    backgroundColor: [
                        '#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                    },
                    title: {
                        display: true,
                        text: 'Expenses by Category'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed !== null) {
                                    label += new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(context.parsed);
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Chart Error:', error);
    }
}

// Update the fetchExpenses function to also refresh the chart
async function fetchExpenses() {
    try {
        const response = await fetch(`${API_BASE_URL}/expenses/${USER_ID}`);
        if (!response.ok) throw new Error('Failed to fetch expenses');
        
        const expenses = await response.json();
        renderExpenses(expenses);
        updateTotalBalance(expenses);
        updateSpendingChart(); // Refresh the chart
    } catch (error) {
        console.error('Error:', error);
    }
}

/**
 * Render the list of expenses into the HTML table/list
 */
function renderExpenses(expenses) {
    const listElement = document.getElementById('recent-transactions');
    if (!listElement) return;

    listElement.innerHTML = ''; // Clear existing

    expenses.forEach(expense => {
        const item = document.createElement('div');
        item.className = 'transaction-item'; // Assumes you have this CSS class
        item.innerHTML = `
            <div class="details">
                <strong>${expense.description || 'No description'}</strong>
                <span>${expense.date}</span>
            </div>
            <div class="amount">-₹${parseFloat(expense.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            <button onclick="deleteExpense(${expense.id})" class="delete-btn">Delete</button>
        `;
        listElement.appendChild(item);
    });
}

/**
 * Calculate and display the total balance
 */
function updateTotalBalance(expenses) {
    const balanceElement = document.getElementById('total-balance');
    if (!balanceElement) return;

    const total = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    balanceElement.innerText = `₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

/**
 * Handle form submission to add a new expense
 */
async function handleFormSubmit(event) {
    event.preventDefault();

    const formData = {
        user_id: USER_ID,
        amount: document.getElementById('amount').value,
        category_id: document.getElementById('category').value,
        date: document.getElementById('date').value,
        description: document.getElementById('description').value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/expenses`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            event.target.reset(); // Clear the form
            fetchExpenses(); // Refresh the list and balance
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error adding expense:', error);
    }
}

/**
 * Delete an expense by ID
 */
async function deleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense?')) return;

    try {
        const response = await fetch(`${API_BASE_URL}/expenses/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            fetchExpenses(); // Refresh the list
        }
    } catch (error) {
        console.error('Error deleting expense:', error);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('expense-form');
    if (form) {
        form.addEventListener('submit', handleFormSubmit);
    }
    fetchExpenses();
});
