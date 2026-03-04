import * as storyService from '../services/storyService.js';

export async function feed(req, res, next) {
  try {
    const stories = await storyService.getStoryFeed(req.user.userId);
    res.json(stories);
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const story = await storyService.createStory(req.user.userId, req.body);
    res.status(201).json(story);
  } catch (error) {
    next(error);
  }
}

export async function view(req, res, next) {
  try {
    const story = await storyService.markViewed(req.params.storyId, req.user.userId);
    res.json(story);
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await storyService.removeStory(req.params.storyId, req.user.userId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
