const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  service: String,
  totalAmount: Number,
  categoryType: String,
  paymentMethod: String,
  paymentStatus: String,
  taskerName: String,
  taskerPhone: String,
  taskerImage: String,
  date: String,
  time: String,
  hoursWorked: Number,
  ratePerHour: Number,
  otherExpenses: Number,
  status: String
  // Add more fields as needed
});
 
module.exports = mongoose.model('Order', orderSchema);