// src/app/layout.tsx
import "./globals.css"
import { Inter } from "next/font/google"


const inter = Inter({ subsets: ["latin"] })


export const metadata = {
    title: "Dompet Bersama",
    description: "E-wallet mini dengan Supabase",
}


export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="id" className="dark">
            <body className={inter.className}>{children}</body>
        </html>
    )
}