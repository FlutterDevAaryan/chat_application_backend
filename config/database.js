import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat_app', {
      // for better handling of deprecation warnings
//       MongoDB’s older connection string parser had some issues with handling certain connection string formats, which could lead to warnings or errors.
// The new parser provides better handling of edge cases and is more robust when parsing connection strings. It also aligns with the more modern standards of how MongoDB connection URLs are structured.
// Starting with Mongoose 5.x, the useNewUrlParser option was required to avoid deprecation warnings. Without it, you might see warnings like:
// DeprecationWarning: current URL parser is a legacy
      useNewUrlParser: true,
      // Better connection pooling.
      // Automatic retrying of certain operations when they fail due to network issues or server failures.    
      // Improved handling of replica sets and sharded clusters.      
      // Without this option, the driver might use the older topology engine, which could result in less stable connections or worse performance, especially in production.
      useUnifiedTopology: true,
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

export default connectDB;
