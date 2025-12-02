"use server";

import { cookies } from "next/headers";
import { LoginCredentials, User } from "../model";
import { redirect } from "next/navigation";
// ===== 최신 패턴 (HttpOnly 쿠키 사용) =====

// export async function loginUser(credentials: LoginCredentials) {
//   const response = await fetch("http://localhost:4000/api/auth/login", {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify(credentials),
//   });
//
//   if (!response.ok) {
//     throw new Error("Login failed");
//   }
//
//   const data = await response.json();
//
//   // HttpOnly 쿠키로 토큰 저장 (클라이언트 JS에서 접근 불가)
//   const cookieStore = await cookies();
//   cookieStore.set("accessToken", data.accessToken, {
//     httpOnly: true, // JS로 접근 불가 (XSS 방어)
//     secure: process.env.NODE_ENV === "production", // HTTPS에서만 전송 (프로덕션)
//     sameSite: "strict", // CSRF 방어
//     maxAge: 60 * 60 * 24, // 24시간
//   });
//
//   if (data.refreshToken) {
//     cookieStore.set("refreshToken", data.refreshToken, {
//       httpOnly: true,
//       secure: process.env.NODE_ENV === "production",
//       sameSite: "strict",
//       maxAge: 60 * 60 * 24 * 7, // 7일
//     });
//   }
//
//   return { user: data.user }; // 토큰은 반환하지 않음 (쿠키에 저장됨)
// }

// export async function logoutUser() {
//   const cookieStore = await cookies();
//
//   // 쿠키 삭제
//   cookieStore.delete("accessToken");
//   cookieStore.delete("refreshToken");
//
//   // 서버에 로그아웃 요청 (선택사항)
//   await fetch("http://localhost:4000/api/auth/logout", {
//     method: "POST",
//   });
//
//   return { success: true };
// }
//
export async function getUserProfile(userId: string): Promise<User> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  const response = await fetch(`http://localhost:4000/api/users/${userId}`, {
    headers: {
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch user profile");
  }

  const user = await response.json();
  return user;
}

// entities/user/api/authAction.ts

// ... 기존 코드 ...

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    return null; // 토큰이 없으면 로그인 안 된 상태
  }

  try {
    // 백엔드에 '내 정보'를 요청하는 엔드포인트가 있다고 가정 (/me 또는 /profile)
    // 만약 userId가 토큰에 있다면 디코딩 로직이 필요할 수도 있습니다.
    const response = await fetch("http://localhost:4000/api/auth/me", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      // Next.js 15 캐싱 정책 (필요에 따라 설정)
      next: { tags: ["session"] },
    });

    if (!response.ok) {
      return null; // 토큰 만료 등의 이유로 실패 시 null 반환
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch current user", error);
    return null;
  }
}

// formState의 타입 정의
export type LoginState = {
  message?: string | null;
  errors?: {
    username?: string[];
    password?: string[];
  };
};

// useActionState와 호환되도록 시그니처 변경 (prevState, formData)
export async function loginUserAction(
  prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  // 1. FormData에서 값 추출
  const email = formData.get("email") as string; // name="username" 이므로
  const password = formData.get("password") as string;

  await new Promise((resolve) => setTimeout(resolve, 3000));
  // 간단한 유효성 검사 (필요 시 Zod 같은 라이브러리 사용 추천)
  if (!email || !password) {
    return { message: "아이디와 비밀번호를 모두 입력해주세요." };
  }

  try {
    const response = await fetch("http://localhost:4000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }), // 백엔드 스펙에 맞게 키 이름 조정
    });

    if (!response.ok) {
      return { message: "아이디 또는 비밀번호가 일치하지 않습니다." };
    }

    const data = await response.json();

    // 2. 쿠키 설정
    const cookieStore = await cookies();
    cookieStore.set("accessToken", data.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24,
    });

    if (data.refreshToken) {
      cookieStore.set("refreshToken", data.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
  } catch (error) {
    console.error("Login error:", error);
    return { message: "서버 연결에 실패했습니다." };
  }

  // 3. 성공 시 리다이렉트 (try-catch 밖에서 해야 함)
  // Next.js에서 redirect는 에러를 throw하는 방식으로 동작하기 때문
  redirect("/");
}

export async function logoutUserAction() {
  const cookieStore = await cookies();
  cookieStore.delete("accessToken");
  cookieStore.delete("refreshToken");

  // 로그아웃 후 홈이나 로그인 페이지로 리다이렉트
  redirect("/");
}
