import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!adminDb) {
    return NextResponse.json({ error: 'Firebase Admin SDK not properly configured. Check .env.local.' }, { status: 500 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const subjectsParam = searchParams.get('subjects');

    if (!subjectsParam) {
      return NextResponse.json({ error: 'Missing subjects parameter' }, { status: 400 });
    }

    const subjectsArray = subjectsParam.split(',').map((s) => s.trim()).filter(Boolean);

    if (subjectsArray.length === 0) {
      return NextResponse.json({ error: 'No valid subjects provided' }, { status: 400 });
    }

    const snapshot = await adminDb
      .collection('teachers')
      .where('subject', 'in', subjectsArray)
      .get();

    const teachers = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name,
        subject: data.subject,
        email: data.email,
      };
    });

    return NextResponse.json({ teachers });
  } catch (error) {
    console.error('Error fetching teachers by subjects (Admin):', error);
    return NextResponse.json({ error: 'Failed to fetch teachers' }, { status: 500 });
  }
}
