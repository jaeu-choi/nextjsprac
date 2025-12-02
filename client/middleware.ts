import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // 1. 쿠키에서 토큰 가져오기 (NextRequest에서는 동기적으로 접근 가능)
  const accessToken = request.cookies.get("accessToken")?.value;
  const refreshToken = request.cookies.get("refreshToken")?.value;

  // 2. Access Token이 있으면 통과 (가장 일반적인 경우)
  if (accessToken) {
    return NextResponse.next();
  }

  // 3. Access Token은 없고 Refresh Token만 있는 경우 -> 갱신 시도
  if (!accessToken && refreshToken) {
    try {
      console.log("🔄 Access Token 만료됨. 토큰 갱신 시도...");

      // 백엔드에 토큰 갱신 요청 (Backend API 스펙에 맞춰 수정 필요)
      const refreshResponse = await fetch(
        "http://localhost:4000/api/auth/refresh",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            // 만약 백엔드가 쿠키로만 토큰을 받는다면 헤더에 쿠키를 실어줘야 함
            // Cookie: `refreshToken=${refreshToken}`,
          },
          // 만약 백엔드가 Body로 받는다면:
          body: JSON.stringify({ refreshToken }),
        },
      );

      if (!refreshResponse.ok) {
        throw new Error("Failed to refresh token");
      }

      const newTokens = await refreshResponse.json();

      // 4. 갱신 성공 시: 원래 가려던 페이지로 이동하되, 새 쿠키를 설정해서 응답
      const response = NextResponse.next();

      // 새 Access Token 쿠키 설정
      response.cookies.set("accessToken", newTokens.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 60 * 60 * 24, // 24시간 (기존 설정 유지)
      });

      // (선택) Refresh Token이 같이 갱신되는 경우 (Rotation)
      if (newTokens.refreshToken) {
        response.cookies.set("refreshToken", newTokens.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 60 * 60 * 24 * 7,
        });
      }

      console.log("✅ 토큰 갱신 성공");
      return response;
    } catch (error) {
      console.error("❌ 토큰 갱신 실패:", error);

      // 5. 갱신 실패 시: 로그아웃 처리 (쿠키 삭제)하고 로그인 페이지나 홈으로 보낼 수도 있음
      // 여기서는 단순히 토큰이 없는 상태로 진행시킴 (CommonUserSection이 보이게 됨)
      const response = NextResponse.next();
      response.cookies.delete("accessToken");
      response.cookies.delete("refreshToken");
      return response;
    }
  }

  // 6. 둘 다 없으면 그냥 진행 (비로그인 상태 -> CommonUserSection 렌더링)
  return NextResponse.next();
}

// 미들웨어가 실행될 경로 설정 (정적 파일, 이미지 등 제외)
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
