export async function getStaticProps() {
  return {
    props: {}
  }
}

export default function TermsOfService() {

  return (
    <div className="max-w-4xl mx-auto px-4 py-20 font-sans text-gray-800">
      <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
      <p className="mb-4">Last Updated: {new Date().toLocaleDateString()}</p>
      <section className="mb-8">
        <h2 className="text-2xl font-bold mb-4">1. Acceptance of Terms</h2>
        <p className="mb-4">By using one2notion, you agree to these Terms of Service. This is an independent efficiency tool and is not officially affiliated with Notion Labs, Inc.</p>
      </section>
      <section className="mb-8">
        <h2 className="text-2xl font-bold mb-4">2. Acceptable Use</h2>
        <p className="mb-4">You agree to use this extension solely for personal or professional web clipping and data extraction purposes complying with copyright laws.</p>
      </section>
      <section className="mb-8">
        <h2 className="text-2xl font-bold mb-4">3. Contact Support</h2>
        <p className="mb-4">For any technical support or billing inquiries, reach out to: <strong>faiz2agi@gmail.com</strong></p>
      </section>
      <a href="/" className="text-blue-600 hover:underline">&larr; Back to Home</a>
    </div>
  );
}
