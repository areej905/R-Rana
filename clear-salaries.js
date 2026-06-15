import mongoose from 'mongoose';

mongoose.connect('mongodb://127.0.0.1:27017/beautifyhub')
  .then(async () => {
    await mongoose.connection.collection('salarycycles').deleteMany({});
    console.log('Salaries deleted');
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
