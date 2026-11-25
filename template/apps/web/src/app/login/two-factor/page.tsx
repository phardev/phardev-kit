/**
 * Soft-auth 2FA challenge screen (#90).
 * Reached when getAuth().needsTwoFactorScreen(headers) is true on /login.
 * Challenge itself goes through Better Auth /api/auth/* (server-side).
 */
export default function TwoFactorPage() {
  return (
    <main>
      <h1>Vérification en deux étapes</h1>
      <p>Challenge 2FA — Better Auth est monté sur /api/auth/*.</p>
    </main>
  );
}
