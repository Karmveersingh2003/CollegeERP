const paginate = (query, page = 1, limit = 10) => {
  const skip = (Number(page) - 1) * Number(limit);
  return query.skip(skip).limit(Number(limit));
};

const paginateMeta = (total, page, limit) => ({
  total,
  page: Number(page),
  pages: Math.ceil(total / limit),
  limit: Number(limit),
});

module.exports = { paginate, paginateMeta };
