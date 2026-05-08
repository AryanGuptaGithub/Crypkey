export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-white to-zinc-100 dark:from-black dark:to-zinc-900 font-sans px-4">
      <main className="flex w-full max-w-3xl flex-col items-center sm:items-start justify-center text-center sm:text-left py-20">

        {/* Heading */}
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
          Welcome Back, Varun 👋
        </h1>

        <p className="mt-4 max-w-md text-lg text-zinc-600 dark:text-zinc-400">
          To get started, click the button below and continue to your dashboard.
        </p>

        {/* Button */}
        <a
          href="/login"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-full px-8 text-base font-medium
            bg-black text-white dark:bg-white dark:text-black 
            transition-all duration-300 hover:scale-[1.03] hover:shadow-lg"
        >
          Login
        </a>

        {/* Optional small footer */}
        <p className="mt-6 text-xs text-zinc-500 dark:text-zinc-600">
          Secure • Fast • Minimal
        </p>

      </main>
    </div>
  );
}
