import mongoose from "mongoose";
const connectdb=async()=>{
    try {
        await mongoose.connect(process.env.MONGODB_URI)
        console.log("Database Conneted");
    } catch (error) {
        console.log(`Database error ${error}`);
    }
}
export default connectdb