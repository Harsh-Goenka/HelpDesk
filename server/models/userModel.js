import bcrypt from "bcrypt";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 100 },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            trim: true,
            match: [/.+@.+\..+/, "Please enter a valid email"],
        },
        // `select: false` keeps the hash out of every query that does not ask for it.
        password: { type: String, required: [true, "Password is required"], select: false },
        role: { type: String, required: true, enum: ["user", "agent", "admin"], default: "user" },
        demo: { type: Boolean, default: false },
        inviteHash: { type: String, select: false },
        inviteExpires: { type: Date, select: false },
    },
    {
        timestamps: true,
        toJSON: {
            // A second lock: even a user loaded with its hash is sent without it.
            transform(_doc, json) {
                delete json.password;
                delete json.inviteHash;
                delete json.inviteExpires;
                return json;
            },
        },
    }
);

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    const rounds = Number.parseInt(process.env.SALT, 10) || 10;
    this.password = await bcrypt.hash(this.password, rounds);
});

export default mongoose.model("User", userSchema);
