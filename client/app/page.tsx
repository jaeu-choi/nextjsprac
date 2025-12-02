import Image from "next/image";
import { LogoutButton } from "@features/Login";
import { getCurrentUser } from "@entities/user";
export default async function Home() {
  const user = await getCurrentUser();
  return (
    <div className="flex flex-col">
      <header className="flex justify-between items-center">
        헤더
        <div>
          {user ? (
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                {user.name}님 환영합니다
              </span>
              <LogoutButton />
            </div>
          ) : (
            /* 비로그인 상태일 때: 로그인 링크 */
            <a href="/login">로그인</a>
          )}
        </div>
      </header>
      <section>섹션</section>
    </div>
  );
}
