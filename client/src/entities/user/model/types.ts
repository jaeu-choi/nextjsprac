export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export type UserRole = "student" | "instructor" | "admin";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  enrolledCourses?: string[];
}
