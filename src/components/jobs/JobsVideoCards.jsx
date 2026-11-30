"use client";

import { FaPlay, FaYoutube } from "react-icons/fa";
import HeroVideoModal from "@/components/HeroVideoModal";

// Career Mitra YouTube videos shown in the Latest Job Notifications header.
// To add / change a video: put its YouTube id (the part after youtu.be/) and its title here.
export const JOB_VIDEOS = [
  {
    id: "7ZL02eeLbqo",
    title: "How to Register on NATS Portal 2026 | Student Registration Step by Step | APAAR ID, OTP & e-KYC",
  },
  {
    id: "3ZCXBl4jx5w",
    title: "ISRO SDSC SHAR Recruitment 2026 | 400 Apprentice Posts | Apply Through UMANG App | Telugu",
  },
];

const CHANNEL_URL = "https://www.youtube.com/@myCareerMitra";

function VideoCard({ video, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`Watch video: ${video.title}`}
      className="group flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-2 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md hover:shadow-orange-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 cursor-pointer"
    >
      {/* Thumbnail (16:9) with play button */}
      <span className="relative block w-28 sm:w-32 shrink-0 overflow-hidden rounded-lg bg-gray-100 aspect-video">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/25" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white shadow-lg ring-2 ring-white/80 transition-transform duration-200 group-hover:scale-110">
            <FaPlay size={10} className="ml-0.5" />
          </span>
        </span>
      </span>

      {/* Title */}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-gray-800 group-hover:text-orange-600 transition-colors">
          {video.title}
        </span>
        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-red-600">
          <FaPlay size={8} /> Watch now
        </span>
      </span>
    </button>
  );
}

// Right side of the header on wide screens; a 2-up row under the search on smaller ones.
export default function JobsVideoCards() {
  return (
    <section aria-label="Career Mitra video guides" className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-900">
          <FaYoutube size={18} className="text-red-600" />
          Video guides
        </h2>
        <a
          href={CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-orange-600 hover:text-orange-700 hover:underline"
        >
          More videos →
        </a>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
        {JOB_VIDEOS.map((video) => (
          <HeroVideoModal
            key={video.id}
            videoId={video.id}
            videoTitle={video.title}
            renderTrigger={(open) => <VideoCard video={video} onOpen={open} />}
          />
        ))}
      </div>
    </section>
  );
}
