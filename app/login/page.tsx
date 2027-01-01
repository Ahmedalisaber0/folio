import { getCurrentUser, listDemoUsers } from "@/lib/session";
import { LoginPicker } from "../ui/login-picker";

export default async function LoginPage() {
  const [user, users] = await Promise.all([getCurrentUser(), listDemoUsers()]);
  if (user) {
    return <LoginPicker users={users} signedInAs={user.name} />;
  }
  return <LoginPicker users={users} />;
}
