const Post = require("../models/Post");
const logger = require("../utils/logger");
const { publishEvent } = require("../utils/rabbitmq");
const { validateCreatePost } = require("../utils/validation");

async function inValidateCache(req, input) {
  const cacheKey = `post:${input}`;
  await req.redisClient.del(cacheKey);
  const keys = await req.redisClient.keys("posts:*");
  if (keys.length > 0) {
    for (const key of keys) {
      await req.redisClient.del(key);
      logger.info("Cache invalidated for key: %s", key);
    }
  }
}

const createPost = async (req, res) => {
  logger.info("Received request to create post: %o", req.body);
  try {
    const { error } = validateCreatePost(req.body);
    if (error) {
      logger.warn("Post creation validation failed: %o", error.details);
      return res
        .status(400)
        .json({ success: false, message: error.details[0].message });
    }
    const { content, mediaIds } = req.body;

    if (!req.user || !req.user.userId) {
      logger.warn("Attempt to create post without authenticated user");
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }

    if (!content || typeof content !== "string" || content.trim() === "") {
      return res
        .status(400)
        .json({ success: false, message: "Post content is required" });
    }

    const newlyCreatedPost = new Post({
      user: req.user.userId,
      content,
      mediaIds: mediaIds || [],
    });
    await newlyCreatedPost.save();

    //publish rabbitmq event for search service
    await publishEvent("post.created", {
      postId: newlyCreatedPost._id.toString(),
      userId: newlyCreatedPost.user.toString(),
      content: newlyCreatedPost.content,
      createdAt: newlyCreatedPost.createdAt,
    });

    await inValidateCache(req, newlyCreatedPost._id.toString());
    logger.info("Post created successfully: %o", newlyCreatedPost);
    res
      .status(201)
      .json({ success: true, message: "Post created successfully" });
  } catch (error) {
    logger.error("Error creating post: %o", error);
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getAllPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;

    const cacheKey = `posts:${page}:${limit}`;
    const cachedPost = await req.redisClient.get(cacheKey);
    if (cachedPost) {
      logger.info("Serving posts from cache for key: %s", cacheKey);
      return res
        .status(200)
        .json({ success: true, data: JSON.parse(cachedPost) });
    }

    const posts = await Post.find({})
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit);
    const totalNoOfPosts = await Post.countDocuments({});
    const result = {
      posts,
      currentPage: page,
      totalpages: Math.ceil(totalNoOfPosts / limit),
      totalPosts: totalNoOfPosts,
    };

    //cache the result for future requests
    await req.redisClient.setex(cacheKey, 300, JSON.stringify(result));

    logger.info("All posts fetched successfully");
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    logger.error("Error fetching posts: %o", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getPost = async (req, res) => {
  try {
    const postId = req.params.id;

    const cacheKey = `post:${postId}`;
    const cachedPost = await req.redisClient.get(cacheKey);
    if (cachedPost) {
      logger.info("Serving posts from cache for key: %s", cacheKey);
      return res
        .status(200)
        .json({ success: true, data: JSON.parse(cachedPost) });
    }

    const post = await Post.findById(postId);
    if (!post) {
      logger.warn("Post not found with ID: %s", postId);
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }

    //cache the result for future requests
    await req.redisClient.setex(cacheKey, 300, JSON.stringify(post));
    logger.info("Post fetched successfully: %s", postId);
    res.status(200).json({ success: true, data: post });
  } catch (error) {
    logger.error("Error fetching post: %o", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const deletePost = async (req, res) => {
  try {
    const postId = req.params.id;

    const postById = await Post.findOneAndDelete({
      _id: postId,
      user: req.user.userId,
    });
    if (!postById) {
      logger.warn("Post not found with ID: %s", postId);
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }
    //publish post delete method to rabbitmq
    await publishEvent("post.deleted", {
      postId: postById._id.toString(),
      userId: req.user.userId,
      mediaIds: postById.mediaIds,
    });

    await inValidateCache(req, postId);
    logger.info("Post deleted successfully: %s", postId);
    res
      .status(200)
      .json({ success: true, message: "Post deleted successfully" });
  } catch (error) {
    logger.error("Error deleting post: %o", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  createPost,
  getAllPosts,
  getPost,
  deletePost,
};
