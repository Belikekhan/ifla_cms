export default function DebugPage() {
  const envVars = {
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-mono">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow-sm">
        <h1 className="text-2xl font-bold mb-2">Environment Variables Debug</h1>
        <p className="text-red-500 font-bold mb-8">⚠️ Delete this page before production</p>
        
        <div className="space-y-4">
          {Object.entries(envVars).map(([key, value]) => (
            <div key={key} className="flex justify-between items-center p-4 bg-gray-50 rounded border">
              <span className="font-semibold text-gray-700">{key}</span>
              <div className="flex items-center gap-3">
                {value ? (
                  <>
                    <span className="text-gray-500 text-sm truncate max-w-[200px]">{value}</span>
                    <span className="text-xl">✅</span>
                  </>
                ) : (
                  <>
                    <span className="text-red-500 font-bold">undefined</span>
                    <span className="text-xl">❌</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
