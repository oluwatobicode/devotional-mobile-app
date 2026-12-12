import seedUsers from "@/data/users.json";
import type { User } from "@/stores/auth";

type StoredUser = User & { password: string };

// A fake "server": a list of users kept in memory. It forgets anyone who signed up once the
// app restarts (the signed-in user is still saved on the phone by the auth store).
const users: StoredUser[] = [...seedUsers];
const wait = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));
const toUser = ({ password, ...user }: StoredUser): User => user;
const clean = (email: string) => email.trim().toLowerCase();

export const signIn = async (email: string, password: string) => {
  await wait();
  const user = users.find(
    (u) => clean(u.email) === clean(email) && u.password === password,
  );
  if (!user) throw new Error("Wrong email or password");
  return toUser(user);
};

export const signUp = async (name: string, email: string, password: string) => {
  await wait();
  const user = users.find((u) => clean(u.email) === clean(email));
  if (user) throw new Error("Email already in use");
  const newUser: StoredUser = {
    id: String(Date.now()),
    name: name.trim(),
    email: clean(email),
    password,
    emailVerified: false,
    joinedAt: new Date().toISOString(),
  };
  users.push(newUser);
  return toUser(newUser);
};

export const sendResetLink = async (email: string) => {
  await wait();
};

export const resetPassword = async (password: string) => {
  await wait();
};

export type ProfileChanges = Pick<User, "name" | "email" | "campus">;

/** Saves a new name, email or campus. A new email has to be confirmed again. */
export const updateProfile = async (current: User, changes: ProfileChanges) => {
  await wait();
  const email = clean(changes.email);
  const taken = users.some((u) => u.id !== current.id && clean(u.email) === email);
  if (taken) throw new Error("Email already in use");

  const emailChanged = email !== clean(current.email);
  const updated: User = {
    ...current,
    name: changes.name.trim(),
    email,
    campus: changes.campus?.trim() || undefined,
    emailVerified: emailChanged ? false : current.emailVerified,
  };

  const stored = users.find((u) => u.id === current.id);
  if (stored) Object.assign(stored, updated);
  return updated;
};

export const changePassword = async (userId: string, currentPassword: string, newPassword: string) => {
  await wait();
  const stored = users.find((u) => u.id === userId);
  // Only check the old password when the fake server still remembers this user.
  if (stored && stored.password !== currentPassword) {
    throw new Error("That isn't your current password");
  }
  if (stored) stored.password = newPassword;
};

/** Deletes the account. `password` is only checked when the user typed one instead of DELETE. */
export const deleteAccount = async (userId: string, password?: string) => {
  await wait();
  const index = users.findIndex((u) => u.id === userId);
  if (password !== undefined && index >= 0 && users[index].password !== password) {
    throw new Error("Wrong password");
  }
  if (index >= 0) users.splice(index, 1);
};
