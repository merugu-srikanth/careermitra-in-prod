"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaPlay, FaArrowRight } from "react-icons/fa";
import { IoClose } from "react-icons/io5";

// For useSyncExternalStore: nothing to subscribe to, we only need to know if we are in the browser.
const noopSubscribe = () => () => {};

// Career Mitra YouTube channel (@Career_Mitra_Official) uploads playlist —
// always plays the channel's newest video first. To pin one specific video
// instead, set VIDEO_ID (e.g. "ru-Qp4f1v8I") and it takes priority.
const UPLOADS_PLAYLIST_ID = "UUpsa4-5c3GG17b0kZ28SzeA";
export const VIDEO_ID = "bHJ4nvF4Jhc"; // "How to Register on Careermitra" — https://youtu.be/bHJ4nvF4Jhc

const EMBED_URL = VIDEO_ID
    ? `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0&modestbranding=1`
    : `https://www.youtube-nocookie.com/embed/videoseries?list=${UPLOADS_PLAYLIST_ID}&autoplay=1&rel=0&modestbranding=1`;

// Pass `renderTrigger={(open) => <YourCard onClick={open} />}` to open the
// video from your own element instead of the default pill button.
// Pass `videoId` (+ `videoTitle`) to play a specific video; without it the default above plays.
export default function HeroVideoModal({ label = "See How To Register On Careermitra", renderTrigger, videoId, videoTitle = "Career Mitra on YouTube" }) {
    const [open, setOpen] = useState(false);
    const embedUrl = videoId
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&modestbranding=1`
        : EMBED_URL;
    // The popup is rendered into <body> (portal), which only exists in the browser.
    const portalReady = useSyncExternalStore(noopSubscribe, () => true, () => false);

    // Esc to close + lock page scroll while the modal is open.
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <>
            {renderTrigger ? renderTrigger(() => setOpen(true)) : (
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="group mt-6 sm:mt-7 inline-flex max-w-full items-center gap-2.5 sm:gap-3 rounded-full border border-orange-200 bg-white py-1.5 pl-1.5 pr-4 sm:pr-5 text-left text-[13px] sm:text-sm font-bold leading-snug text-slate-900 shadow-[0_10px_30px_-12px_rgba(249,115,22,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-[0_14px_34px_-12px_rgba(249,115,22,0.6)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 cursor-pointer"
                aria-haspopup="dialog"
            >
                <span className="relative flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-orange-500 to-orange-600 text-white shadow-md">
                    <span className="absolute inset-0 rounded-full bg-orange-400/50 animate-ping" />
                    <FaPlay size={12} className="relative ml-0.5" />
                </span>
                <span className="whitespace-nowrap pr-2 sm:pr-4">{label}</span>
                <FaArrowRight size={13} className="shrink-0 text-orange-500 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            )}

            {portalReady && createPortal(<AnimatePresence>
                {open && (
                    <motion.div
                        key="video-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                        style={{ zIndex: 2147483000 }}
                        onClick={() => setOpen(false)}
                        role="dialog"
                        aria-modal="true"
                        aria-label={videoTitle}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.94 }}
                            transition={{ duration: 0.22, ease: "easeOut" }}
                            onClick={(e) => e.stopPropagation()}
                            // Phones: full-width 16:9. Tablet/desktop: 70% of screen width & height.
                            className="relative w-full aspect-video md:aspect-auto md:w-[70vw] md:h-[70vh] overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/10"
                        >
                            <iframe
                                src={embedUrl}
                                title={videoTitle}
                                className="absolute inset-0 h-full w-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                            />
                        </motion.div>

                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Close video"
                            className="absolute right-3 top-3 sm:right-5 sm:top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                            <IoClose size={24} />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>, document.body)}
        </>
    );
}
