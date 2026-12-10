import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import type { Payload } from 'payload'

import type { Entry } from '@/payload-types'

import type { ToRichText } from './import'

/** Markdown → Lexical with the project's default editor features (headings, lists, links, quotes …). */
export async function markdownConverter(payload: Payload): Promise<ToRichText> {
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  return (markdown) => convertMarkdownToLexical({ editorConfig, markdown }) as Entry['body']
}
