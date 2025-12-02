import { logoutUserAction } from "@entities/user";

export const LogoutButton = () => {
  return (
    <form action={logoutUserAction}>
      <button
        type="submit"
        className="text-sm font-medium text-gray-700 hover:text-red-600"
      >
        로그아웃
      </button>
    </form>
  );
};
