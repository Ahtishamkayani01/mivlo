import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET as string;
if (!SECRET) {
  throw new Error("JWT_SECRET is missing in .env");
}

export function signToken(id: string) {
  return jwt.sign({ userId: id }, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string) {
  return jwt.verify(token, SECRET) as { userId: string };
}
