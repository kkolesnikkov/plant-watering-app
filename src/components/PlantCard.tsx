import { Button, Tag } from '@carbon/react'
import { motion } from 'framer-motion'
import type { Plant } from '../types'
import { formatDayWithWeekday } from '../lib/date'
import { nextWateringDate } from '../lib/schedule'
import type { PlantStatus } from '../lib/schedule'

type Props = {
  plant: Plant
  status: PlantStatus
  onWater: () => void
  onEdit: () => void
}

type TagType = 'red' | 'blue' | 'gray'

function tagTypeFor(status: PlantStatus): TagType {
  if (status.kind === 'overdue') return 'red'
  if (status.kind === 'today') return 'blue'
  return 'gray'
}

export function PlantCard({ plant, status, onWater, onEdit }: Props) {
  const name = plant.name.trim()
  const dateLabel = formatDayWithWeekday(nextWateringDate(plant))
  const isEarly = status.kind === 'upcoming'

  return (
    <motion.article
      className={`card card--${status.kind}`}
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: 'spring' as const, stiffness: 350, damping: 24 }}
    >
      <button
        type="button"
        className="card__main"
        onClick={onEdit}
      >
        <span className="sr-only">
          {name ? `Редактировать: ${name}` : 'Редактировать растение'}
        </span>
        <span className="card__photo" aria-hidden="true">
          {plant.photo?.startsWith('data:image/') ? (
            <img src={plant.photo} alt="" />
          ) : (
            <span className="card__emoji">{plant.photo ?? '🌿'}</span>
          )}
        </span>
        <span className="card__text">
          {name && <span className="card__name">{name}</span>}
          <Tag as="span" type={tagTypeFor(status)} size="md" className="card__tag">
            {status.label}
          </Tag>
          <span className="card__date">{dateLabel}</span>
        </span>
      </button>
      <Button
        kind={isEarly ? 'ghost' : 'primary'}
        size="md"
        className={isEarly ? 'card__water card__water--early' : 'card__water'}
        onClick={onWater}
        aria-label={isEarly ? `Полить «${name}» позже` : `Полить «${name}»`}
      >
        Полить
      </Button>
    </motion.article>
  )
}
