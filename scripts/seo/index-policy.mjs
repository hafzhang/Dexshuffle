// 页面索引发布策略。
// 数据完整性通过校验时默认全量索引；如需分批上线，可降低 pokemon.rolloutLimit，
// 超出限制的详情页仍会生成，但会带 noindex 且不进入 sitemap。

export const SEO_POLICY = {
  generation: {
    enabled: true,
    indexable: true,
  },
  pokemonType: {
    enabled: true,
    indexable: true,
  },
  pokedex: {
    enabled: true,
    indexable: true,
  },
  pokemon: {
    enabled: true,
    indexable: true,
    rolloutLimit: 1025,
  },
};
