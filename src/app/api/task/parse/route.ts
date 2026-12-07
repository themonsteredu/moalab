import {NextResponse} from 'next/server';
export function POST(){return NextResponse.json({error:'개인 업무배분이 종료되었어요.'},{status:410});}
