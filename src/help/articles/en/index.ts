import type { HelpArticle } from '../../help-content'
import { HEALTH_ARTICLES } from './health'
import { MINDSET_ARTICLES } from './mindset'
import { SUPPORT_ARTICLES } from './support'
import { TECHNIQUE_ARTICLES } from './technique'
import { TRAINING_ARTICLES } from './training'

export const ARTICLES: HelpArticle[] = [...TECHNIQUE_ARTICLES, ...TRAINING_ARTICLES, ...MINDSET_ARTICLES, ...HEALTH_ARTICLES, ...SUPPORT_ARTICLES]
