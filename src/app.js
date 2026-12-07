import * as yup from 'yup'
import { proxy } from 'valtio/vanilla'
import initView from './view.js'
import i18next from 'i18next'
import resources from './locales/index.js'
import axios from 'axios'

yup.setLocale({
  mixed: {
    required: 'errors.required',
    notOneOf: 'errors.notOneOf'
  },
  string: {
    url: 'errors.invalidUrl'
  }
})

function validateURL (url, feeds) {
  const savedUrls = feeds.map(feed => feed.url)
  const schema = yup.string().required().url().notOneOf(savedUrls)
  return schema.validate(url.trim())
 
}

function makeProxyURL (url) {
  const address = new URL('https://allorigins.hexlet.app/get')
  address.searchParams.set('disableCache', true)
  address.searchParams.set('url', url)
  return address.toString()
}

function parseXML (data) {

  const xmlString = typeof data === 'string' ? JSON.parse(data).contents : data.contents
  const parser = new DOMParser()
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml')

  if (xmlDoc.querySelector('parsererror')) {
    throw new Error('XML parsing error')
  }

  if (!xmlDoc.querySelector('channel')) {
    throw new Error('invalid RSS error')
  }
  const feed = {}
  feed.title = xmlDoc.querySelector('channel > title')?.textContent ?? ''
  feed.description = xmlDoc.querySelector('channel > description')?.textContent ?? ''

  const posts = Array.from(xmlDoc.querySelectorAll('item')).map(item => {
    const title = item.querySelector('title')?.textContent ?? ''
    const description = item.querySelector('description')?.textContent ?? ''
    const link = item.querySelector('link')?.textContent ?? ''
    return { title, description, link }
  })

  return { feed, posts }
}

function checkUpdates (state) {

  const postLinks = new Set(state.posts.map(({ link }) => link))

  const promises = state.feeds.map(({ id: currentFeedId, url }) => {

    return axios.get(makeProxyURL(url))
    .then(response => parseXML(response.data))
    .then(({ posts: rawPosts }) => {

      const preparedPosts = rawPosts.filter(({ link }) => !postLinks.has(link))
      .map(post => {
        return {...post, id: crypto.randomUUID(), feedId: currentFeedId }
      })
      state.posts.unshift(...preparedPosts)
    })
  })

  Promise.allSettled(promises).finally(() => {
    setTimeout(checkUpdates, 5000, state)
  })
}

export default () => {

  const state = proxy({
    form: {
      error: null,
      status: 'filling',
      valid: null
    },
    feeds: [],
    posts: [],
    loadingProcess: {
      status: 'idle',
      error: null
    }, 
    viewedPosts: [],
    modal: {
      postId: null
    }
  })

  const input = document.getElementById('url-input')
  const submitButton = document.querySelector('button[type="submit"]')
  const feedback = document.querySelector('.feedback')
  const form = document.querySelector('.rss-form')
  const posts = document.querySelector('.posts')
  const feeds = document.querySelector('.feeds')
  const dialog = document.getElementById('modal')
  const modalTitle = document.querySelector('.modal-title')
  const modalBody = document.querySelector('.modal-body')
  const articleLink = document.querySelector('.full-article')
  const xButton = document.querySelector('.close')
  const closeButton = document.querySelector('.close-button')
  const elements = { input, submitButton, feedback, form, posts, feeds, dialog, modalTitle, modalBody, articleLink, xButton, closeButton }

  const i18nextInstance = i18next.createInstance()

  return i18nextInstance.init({ lng: 'ru', resources })
  .then(() => {
    
    initView(state, elements, i18nextInstance)

    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const url = new FormData(e.target).get('url')
      let validUrl

      validateURL(url, state.feeds)
      .then(checkedUrl => {
        validUrl = checkedUrl
        state.form.error = null
        state.form.valid = true

        state.loadingProcess.error = null
        state.loadingProcess.status = 'loading'
        return axios.get(makeProxyURL(validUrl))
      })
      .then(response => parseXML(response.data))
      .then(({ feed, posts: rawPosts }) => {
        const feedId = crypto.randomUUID()
        state.feeds.unshift({ ...feed, id: feedId, url: validUrl })
        const preparedPosts = (rawPosts.map(post => {
          return {...post, id: crypto.randomUUID(), feedId }
        }))
        state.posts.unshift(...preparedPosts)
        state.loadingProcess.status = 'success'
      })
      .catch(error => {

        console.error('CATCH ERROR:', error.name, error.message, error.stack)

        if (error.name === 'ValidationError') {
          state.form.error = error.message
          state.form.valid = false
        }
        else if (error.isAxiosError) {
          state.loadingProcess.status = 'failed'
          state.loadingProcess.error = 'errors.network'
        } else {
          state.loadingProcess.status = 'failed'
          state.loadingProcess.error = 'errors.invalidRss'
        }
        
      })   
      
    })

    posts.addEventListener('click', (e) => {
      const postId = e.target.dataset.id
      if (!postId) return

      if (!state.viewedPosts.includes(postId)) {
        state.viewedPosts.push(postId)
      }

      if (e.target.tagName === 'BUTTON') {
        state.modal.postId = postId
      }
    })

    Array.of(xButton, closeButton).forEach(button => {
      button.addEventListener('click', () => {
        state.modal.postId = null
      })
    })

    dialog.addEventListener('close', () => {
      state.modal.postId = null
    })

    setTimeout(checkUpdates, 5000, state)
  })   
}