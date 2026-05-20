const mongoose = require('mongoose');

module.exports = async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGO_URI must be configured');
  }

  await mongoose.connect(mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  console.log('MongoDB connected');
};
