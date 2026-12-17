import { useState } from "react";
import { motion } from "framer-motion";

const BASE = import.meta.env.BASE_URL;
const STICKER_SRC = {
  coffee: `${BASE}assets/coffee.jpg`,
  matcha: `${BASE}assets/matcha.jpg`,
  croissant: `${BASE}assets/croissant.jpg`,
  fries: `${BASE}assets/fries.jpg`,
  grill: `${BASE}assets/grill.jpg`,
  dessert: `${BASE}assets/croissant.jpg`,
  car: `${BASE}assets/trip.jpg`,
  villa: `${BASE}assets/trip.jpg`,
};

export default function FoodSticker({ type = "coffee", size = 44, label = "Menu" }) {
  const [failed, setFailed] = useState(false);
  const src = STICKER_SRC[type] || STICKER_SRC.coffee;

  return (
    <motion.span
      whileHover={{ rotate: -6, scale: 1.12 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 420, damping: 18 }}
      className="food-sticker-frame"
      style={{ width: size, height: size }}
    >
      {!failed ? (
        <img
          src={src}
          alt={label}
          width={size}
          height={size}
          draggable={false}
          onError={() => setFailed(true)}
          className="food-sticker-img"
        />
      ) : (
        <span className="food-sticker-fallback" aria-hidden="true">
          {label.slice(0, 2).toUpperCase()}
        </span>
      )}
    </motion.span>
  );
}
