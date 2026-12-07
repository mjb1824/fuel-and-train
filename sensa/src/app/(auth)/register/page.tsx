import type { Metadata } from "next";
import { RegisterForm } from "@/components/site/AuthForms";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-5xl text-aubergine">Create your private space</h1>
      <p className="mt-3 text-muted">Free to start. No diagnosis needed. Nothing is shared without your permission.</p>
      <div className="mt-8"><RegisterForm /></div>
    </>
  );
}
