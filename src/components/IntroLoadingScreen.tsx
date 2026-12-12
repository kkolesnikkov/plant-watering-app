import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { DriftingGallery } from './DriftingGallery'

// Import images via URL so filenames with quotes work
const img1 = new URL('../assets/500px-2006-12-13Begonia_bowerae01.jpg', import.meta.url).href
const img2 = new URL('../assets/500px-2007-12-17AdventFlowerShop02.jpg', import.meta.url).href
const img3 = new URL('../assets/500px-2014_-_Palácio_do_Jaburu_(11822540766).jpg', import.meta.url).href
const img4 = new URL('../assets/500px-47_year_old_9.75_foot_tall_Dieffenbachia.jpg', import.meta.url).href
const img5 = new URL('../assets/achimenes_major.jpg', import.meta.url).href
const img6 = new URL('../assets/500px-African_violet_(Saintpaulia).jpg', import.meta.url).href
const img7 = new URL('../assets/500px-Anthuriom_andraeanum_hybr_IP0905001.jpg', import.meta.url).href
const img8 = new URL('../assets/500px-Asparagales_-_Aloe_arborescens_-_4.jpg', import.meta.url).href
const img9 = new URL('../assets/photo_2026-11-11_00-04-49.jpg', import.meta.url).href

const IMAGES = [img1, img2, img3, img4, img5, img6, img7, img8, img9]

/** Intro loading screen — drifting photos + title + progress bar */
export function IntroLoadingScreen() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const step = 50
    const timer = setInterval(() => {
      setProgress((p) => {
        const next = p + (step / 3000) * 100
        return next >= 100 ? 100 : next
      })
    }, step)
    return () => clearInterval(timer)
  }, [])

  return (
    <motion.main
      className="intro"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Drifting background photos */}
      <DriftingGallery images={IMAGES} />

      {/* Content overlay */}
      <motion.div
        className="intro__content"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        <h1 className="intro__title">График полива</h1>
        <p className="intro__subtitle">Отслеживайте уход за растениями</p>

        {/* Progress bar */}
        <motion.div
          className="intro__bar"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <motion.div
            className="intro__bar-fill"
            style={{ width: `${progress}%` }}
          />
        </motion.div>
      </motion.div>
    </motion.main>
  )
}
