import { subscribe, snapshot } from 'valtio/vanilla'

function handleError (input, feedback, content) {
  input.classList.remove('border-transparent')
  input.classList.add('border-red-500')
  feedback.classList.remove('text-green-500')
  feedback.classList.add('text-red-500')
  feedback.textContent = content
}

function handleSuccess (input, feedback, content) {
  input.classList.remove('border-red-500')
  input.classList.add('border-transparent')
  feedback.classList.remove('text-red-500')
  feedback.classList.add('text-green-500')
  feedback.textContent = content
}

function lockForm (input, button) {
  input.disabled = true
  button.disabled = true
  button.classList.add('disabled:opacity-50', 'disabled:cursor-not-allowed')
}

function unlockForm (input, button) {
  input.disabled = false
  button.disabled = false
  button.classList.remove('disabled:opacity-50', 'disabled:cursor-not-allowed')
}

function renderCard (container, title, items) {

  container.textContent = ''

  const wrapper = document.createElement('div')
  wrapper.classList.add('bg-white', 'rounded-lg', 'shadow-sm', 'border', 'border-gray-200')

  const headerWrapper = document.createElement('div')
  headerWrapper.classList.add('px-6', 'py-4', 'border-b', 'border-gray-200')

  const header = document.createElement('h2')
  header.classList.add('text-2xl', 'font-normal', 'text-gray-900')
  header.textContent = title

  const list = document.createElement('ul')
  list.classList.add('divide-y', 'divide-gray-200')

  list.append(...items)
  headerWrapper.append(header)
  wrapper.append(headerWrapper, list)
  container.append(wrapper)

}

function renderFeeds (feeds, feedsContainer, i18nextInst) {
  if (feeds.length === 0) return

  const listItems = feeds.map(feed => {
    const listItem = document.createElement('li')
    listItem.classList.add('px-6', 'py-4')

    const feedTitle = document.createElement('h3')
    feedTitle.classList.add('text-base', 'font-medium', 'text-gray-900')
    feedTitle.textContent = feed.title

    const feedDesc = document.createElement('p')
    feedDesc.classList.add('text-sm', 'text-gray-500', 'mt-1')
    feedDesc.textContent = feed.description

    listItem.append(feedTitle, feedDesc)
    return listItem
  })

  renderCard(feedsContainer, i18nextInst.t('headers.feeds'), listItems)
}

function renderPosts (posts, viewedPosts, postsContainer, i18nextInst) {
  if (posts.length === 0) return

  const listItems = posts.map(post => {
    const listItem = document.createElement('li')
    listItem.classList.add('px-6', 'py-4', 'flex', 'justify-between', 'items-start', 'gap-4')

    const link = document.createElement('a')

    if (viewedPosts.includes(post.id)) {
      link.dataset.seen = 'true'
      link.classList.add('font-normal')
    }
    else {
      link.dataset.seen = 'false'
      link.classList.add('font-semibold')
    }

    link.classList.add('text-blue-600', 'hover:underline')
    link.textContent = post.title
    link.href = post.link
    link.dataset.id = post.id
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')

    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = i18nextInst.t('buttons.preview')
    button.dataset.id = post.id
    button.classList.add('rounded', 'border', 'border-blue-600', 'px-3', 'py-1', 'text-sm', 'text-blue-600', 'hover:bg-blue-600', 'hover:text-white', 'shrink-0')

    listItem.append(link)
    listItem.append(button)
    return listItem
  })

  renderCard(postsContainer, i18nextInst.t('headers.posts'), listItems)
}

function renderModal (posts, elements, openPostId) {

  const { dialog, modalTitle, modalBody, articleLink } = elements

  if (openPostId === null) {
    if (!dialog.open) return
    dialog.close()
  }
  else {
    if (!dialog.open) {
      const postToShow = posts.find(({ id }) => id === openPostId)
      modalTitle.textContent = postToShow.title
      modalBody.textContent = postToShow.description
      articleLink.href = postToShow.link
      dialog.showModal()
    }
  }
}

export default (state, elements, i18nextInst) => {

  subscribe(state, render)
  const { input, submitButton, feedback} = elements

  function render () {
    const { form, feeds, posts, loadingProcess, viewedPosts, modal } = snapshot(state)

    if (!form.valid) {
      handleError(input, feedback, i18nextInst.t(form.error))
    } else {
      handleSuccess(input, feedback, '')
      switch (loadingProcess.status) {
        case 'loading':
          lockForm(input, submitButton)
          break
        case 'failed':
          unlockForm(input, submitButton)
          handleError(input, feedback, i18nextInst.t(loadingProcess.error))
          break
        case 'success':
          unlockForm(input, submitButton)
          handleSuccess(input, feedback, i18nextInst.t('feedback.success'))
          input.value = ''
          input.focus()
          break
        default:
          break
      }
    }


    renderFeeds(feeds, elements.feeds, i18nextInst)
    renderPosts(posts, viewedPosts, elements.posts, i18nextInst)
    renderModal(posts, elements, modal.postId)
  }
}