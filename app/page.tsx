import type { Metadata } from 'next';
import { getBlogIndexData } from '@/lib/blog';
import { HomeClient } from './home-client';

export const metadata: Metadata = {
  title: { absolute: 'SnowLine — Aaron Hu 的个人博客' },
  description: '关于前端开发、技术探索与个人成长的博客',
};

export default function HomePage() {
  const { posts } = getBlogIndexData();
  const featuredPost = posts.find((p) => p.featured) || posts[0] || null;
  const recentPosts = posts.filter((p) => p.slug !== featuredPost?.slug).slice(0, 6);

  return <HomeClient featuredPost={featuredPost} recentPosts={recentPosts} />;
}
