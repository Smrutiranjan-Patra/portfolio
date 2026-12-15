import "./SceneBackdrop.css";
import { useEffect, useRef, useState } from "react";
import { ACCENTS } from "../lib/accent";
import { isLowPower } from "../three/capabilities";

/**
 * The page background. With `enable3d`, mounts the WebGL scene; three.js is
 * imported dynamically, so it is a separate chunk that only capable devices
 * download, after the content has painted. Otherwise, or if WebGL fails, a
 * pure-CSS perspective grid stands in.
 */
export const SceneBackdrop = ({ enable3d, accent }) => {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [status, setStatus] = useState(enable3d ? "loading" : "off");

  useEffect(() => {
    if (!enable3d) {
      return undefined;
    }
    let cancelled = false;
    let frame = 0;

    const progress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      return scrollable > 0 ? window.scrollY / scrollable : 0;
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => sceneRef.current?.setProgress(progress()));
    };
    const onPointer = (event) => {
      sceneRef.current?.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        -((event.clientY / window.innerHeight) * 2 - 1)
      );
    };
    const onResize = () => sceneRef.current?.resize();

    import("../three/gridScene")
      .then(({ createGridScene }) => {
        if (cancelled || !canvasRef.current) {
          return;
        }
        sceneRef.current = createGridScene(canvasRef.current, {
          accent: ACCENTS[accent] ?? ACCENTS.green,
          lowPower: isLowPower(),
        });
        sceneRef.current.setProgress(progress());
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("pointermove", onPointer, { passive: true });
        window.addEventListener("resize", onResize);
        setStatus("ready");
      })
      .catch(() => {
        // No WebGL context, or the chunk failed to load: fall back to CSS.
        setStatus("failed");
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // The scene is built once; accent changes are pushed in below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enable3d]);

  useEffect(() => {
    sceneRef.current?.setAccent(ACCENTS[accent] ?? ACCENTS.green);
  }, [accent]);

  const showFallback = status === "off" || status === "failed";

  return (
    <div className="backdrop" aria-hidden="true">
      {enable3d && status !== "failed" && (
        <canvas ref={canvasRef} className="backdrop-canvas" data-ready={status === "ready"} />
      )}
      {showFallback && (
        <div className="backdrop-fallback">
          <div className="backdrop-glow" />
          <div className="backdrop-grid" />
        </div>
      )}
      <div className="backdrop-vignette" />
    </div>
  );
};
