import "dotenv/config";
import { parseId } from "../product/validation/validation";
import {
  SignJWT,
  jwtVerify,
} from "jose";

const secretValue = process.env.JWT_SECRET;

if (!secretValue || secretValue.length < 32) {
  throw new Error(
    "JWT_SECRET must contain at least 32 characters"
  );
}

const secret = new TextEncoder().encode(secretValue);

const issuer =
  process.env.JWT_ISSUER ?? "shopflow";

const audience =
  process.env.JWT_AUDIENCE ?? "shopflow-api";

export type UserRole = "customer" | "admin";

export interface AuthUser {
  id: string;
  role: UserRole;
}

export async function signAccessToken(
  user: AuthUser
): Promise<string> {
  return new SignJWT({
    role: user.role,
  })
    .setProtectedHeader({
      alg: "HS256",
    })
    .setSubject(user.id)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function verifyAccessToken(
  token: string
): Promise<AuthUser> {
  const { payload } = await jwtVerify(
    token,
    secret,
    {
      algorithms: ["HS256"],
      issuer,
      audience,
    }
  );

  const subject = parseId(payload.sub);
  if (
    !subject ||
    (
      payload.role !== "customer" &&
      payload.role !== "admin"
    )
  ) {
    throw new Error("Invalid token claims");
  }

  return {
    id: subject,
    role: payload.role,
  };
}
