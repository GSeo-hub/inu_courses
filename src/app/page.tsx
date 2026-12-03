import React, { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Course } from "@/types/course";
import { CourseApp } from "@/components/CourseApp";

async function CourseDataLoader() {
  // Next.js 16 Partial Prerendering에서 동적 요청 시점을 명시
  await connection();

  const supabase = await createClient();

  const { data: courses, error } = await supabase
    .from("courses")
    .select("*");

  if (error) {
    console.error("Failed to fetch courses:", error);
  }

  const allCourses: Course[] = courses || [];

  return <CourseApp initialCourses={allCourses} />;
}

function CourseLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#f8f9fa] flex p-3 sm:p-6 gap-6">
      <div className="w-72 h-[600px] bg-zinc-900 rounded-2xl animate-pulse hidden md:block shrink-0" />
      <div className="flex-1 space-y-8 animate-pulse">
        <div className="h-16 bg-white rounded-2xl border border-zinc-200" />
        <div className="space-y-4">
          <div className="h-7 w-48 bg-zinc-200 rounded-lg" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((card) => (
              <div
                key={card}
                className="h-80 bg-white rounded-2xl border border-zinc-200 p-5 space-y-4"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<CourseLoadingSkeleton />}>
      <CourseDataLoader />
    </Suspense>
  );
}
