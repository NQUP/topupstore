import { Suspense } from "react";

import AuthRoute from "@/components/auth-route";

export default function RegisterPage() { return <Suspense fallback={null}><AuthRoute mode="register" /></Suspense>; }
