import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Search, BookOpen, Brain, Calendar, Users } from "lucide-react";
import { getLandingPageDailyIdiom } from '../services/idiomService.ts';
import authService from '../services/authService.ts';

export default function LandingPage() {
  const navigate = useNavigate();
  const [dailyIdiom, setDailyIdiom] = useState({
    word: '',
    pinyin: '',
    explanation: '',
    story: '',
    usage: { content: '', example: '' },
    literal_comment: ''
  });
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [currentVideo, setCurrentVideo] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    setIsAuthenticated(authService.isAuthenticated());
    
    const fetchDailyIdiom = async () => {
      const data = await getLandingPageDailyIdiom();
      setDailyIdiom(data);
    };
    fetchDailyIdiom();
  }, []);

  const VideoModal = ({ isOpen, onClose, videoSrc }: { isOpen: boolean; onClose: () => void; videoSrc: string }) => {
    if (!isOpen) return null;

    return (
      <div 
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div className="relative w-full max-w-4xl bg-white rounded-lg" onClick={e => e.stopPropagation()}>
          <button 
            className="absolute -top-10 right-0 text-white hover:text-gray-300"
            onClick={onClose}
          >
            Close
          </button>
          <video 
            className="w-full rounded-lg"
            autoPlay 
            loop 
            controls
            playsInline
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-primary">Chinese Idiom Learning System</span>
          </div>
          <nav className="hidden md:flex gap-6 items-center">
            <a href="#features" className="text-sm font-medium transition-colors hover:text-primary">
              Features
            </a>
            <a href="#about" className="text-sm font-medium transition-colors hover:text-primary">
              About
            </a>
            <a href="#audience" className="text-sm font-medium transition-colors hover:text-primary">
              For You
            </a>
            <a href="#daily" className="text-sm font-medium transition-colors hover:text-primary">
              Daily Idiom
            </a>
          </nav>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <button
                onClick={() => navigate('/app')}
                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary/90"
              >
                Get Started
              </button>
            ) : (
              <>
                <button 
                  onClick={() => navigate('/login')}
                  className="hidden md:flex px-4 py-2 text-sm font-medium transition-colors border rounded-md hover:bg-accent"
                >
                  Log In
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary/90"
                >
                  Sign Up Free
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="w-full py-12 md:py-24 lg:py-32 bg-gradient-to-r from-primary/10 to-primary/5">
        <div className="container px-4 md:px-6">
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 items-center">
            <div className="flex flex-col justify-center space-y-4">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                  Where Ancient Chinese Wisdom Meets Modern Learning
                </h1>
                <p className="max-w-[600px] text-gray-500 md:text-xl dark:text-gray-400">
                  Discover the depth and beauty of Chinese idioms through interactive mind maps and AI-powered analysis.
                </p>
              </div>
              <div className="flex flex-col gap-2 min-[400px]:flex-row">
                <button
                  onClick={() => navigate('/app')}
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary/90"
                >
                  Start Learning
                  <ChevronRight className="h-4 w-4 ml-1" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-center">
              <div className="relative w-full max-w-[600px] h-[400px] rounded-lg overflow-hidden shadow-xl">
                <img
                  src="/images/mindmap-preview.png"
                  alt="Interactive Mind Map of Chinese Idiom"
                  className="object-cover w-full h-full"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlight 1: Smart Search & AI Analysis */}
      <section id="features" className="w-full py-8 md:py-12 lg:py-16">
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Our Key Features</h2>
              <p className="max-w-[900px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed dark:text-gray-400">
                This project combines traditional wisdom with modern technology to make learning Chinese idioms engaging
                and effective.
              </p>
            </div>
          </div>

          {/* Software Feature Highlight 1 */}
          <div className="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-2 lg:gap-12">
            <div className="flex flex-col justify-center space-y-4">
              <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm">Search Feature</div>
              <h3 className="text-2xl font-bold tracking-tighter md:text-3xl">Chinese Idiom Search</h3>
              <ul className="space-y-2 text-gray-500 dark:text-gray-400">
                <li className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-primary" />
                  <span>Search Chinese four-character idioms directly</span>
                </li>
                <li className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <span>Get instant pronunciation guide and meaning</span>
                </li>
                <li className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  <span>Learn the cultural context and origin story</span>
                </li>
              </ul>
            </div>
            <div 
              className="rounded-lg border bg-background p-8 shadow-lg cursor-pointer"
              onClick={() => {
                setCurrentVideo('/videos/firstPart.mp4');
                setIsVideoModalOpen(true);
              }}
            >
              <video 
                className="w-full rounded-lg shadow-lg"
                autoPlay 
                loop 
                muted 
                playsInline
              >
                <source src="/videos/firstPart.mp4" type="video/mp4" />
              </video>
              <div className="mt-4">
                <p className="text-sm text-gray-500 text-center">
                  Intelligent search and AI-powered analysis in action (Click to enlarge)
                </p>
              </div>
            </div>
          </div>

          {/* Software Feature Highlight 2 */}
          <div className="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-2 lg:gap-12">
            <div 
              className="order-2 lg:order-1 rounded-lg border bg-background p-8 shadow-lg cursor-pointer"
              onClick={() => {
                setCurrentVideo('/videos/secondPart.mp4');
                setIsVideoModalOpen(true);
              }}
            >
              <video 
                className="w-full rounded-lg shadow-lg"
                autoPlay 
                loop 
                muted 
                playsInline
              >
                <source src="/videos/secondPart.mp4" type="video/mp4" />
              </video>
              <div className="mt-4">
                <p className="text-sm text-gray-500 text-center">
                  Interactive mind maps and visual learning experience (Click to enlarge)
                </p>
              </div>
            </div>
            <div className="order-1 lg:order-2 flex flex-col justify-center space-y-4">
              <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm">Smart Search</div>
              <h3 className="text-2xl font-bold tracking-tighter md:text-3xl">English Description Search</h3>
              <ul className="space-y-2 text-gray-500 dark:text-gray-400">
                <li className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  <span>Describe what you want to express in English</span>
                </li>
                <li className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <span>Find equivalent Chinese idioms for English expressions</span>
                </li>
                <li className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span>Discover Chinese idioms that match your meaning</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Daily Content Section */}
      <section id="daily" className="w-full py-8 md:py-12 lg:py-16 bg-primary/5">
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Daily Idiom</h2>
              <p className="max-w-[900px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed dark:text-gray-400">
                Expand your knowledge with our daily featured idiom, complete with cultural context and practical
                examples.
              </p>
            </div>
          </div>
          <div className="mx-auto max-w-3xl mt-8">
            <div className="overflow-hidden rounded-lg border bg-background shadow-lg">
              <div className="bg-primary text-primary-foreground p-6">
                <h3 className="text-2xl font-bold">今日成语: {dailyIdiom.word}</h3>
                <p className="text-primary-foreground/80 text-lg">{dailyIdiom.pinyin}</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <h4 className="font-semibold text-lg">Meaning</h4>
                  <p>{dailyIdiom.explanation}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-lg">Story Behind</h4>
                  <p>{dailyIdiom.story}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-lg">Modern Usage</h4>
                  <p>{dailyIdiom.usage.example}</p>
                </div>
              </div>
              <div className="bg-muted/50 p-6">
                <button
                  onClick={() => navigate('/app')}
                  className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary/90"
                >
                  Learn More
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Audience Section */}
      <section id="audience" className="w-full py-8 md:py-12 lg:py-16">
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Who It's For</h2>
              <p className="max-w-[900px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed dark:text-gray-400">
                Our platform is designed for anyone interested in Chinese language and culture.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="rounded-lg border bg-background p-6">
              <div className="flex flex-col items-center">
                <Users className="h-10 w-10 text-primary" />
                <h3 className="mt-4 text-xl font-bold">Chinese Language Learners</h3>
              </div>
              <p className="mt-2 text-center text-gray-500">
                Enhance your vocabulary with authentic idioms that are commonly used in everyday conversations and
                literature.
              </p>
            </div>
            <div className="rounded-lg border bg-background p-6">
              <div className="flex flex-col items-center">
                <BookOpen className="h-10 w-10 text-primary" />
                <h3 className="mt-4 text-xl font-bold">Cultural Enthusiasts</h3>
              </div>
              <p className="mt-2 text-center text-gray-500">
                Dive deeper into Chinese culture through idioms that reflect traditional values, historical events,
                and ancient wisdom.
              </p>
            </div>
            <div className="rounded-lg border bg-background p-6">
              <div className="flex flex-col items-center">
                <Brain className="h-10 w-10 text-primary" />
                <h3 className="mt-4 text-xl font-bold">Wisdom Seekers</h3>
              </div>
              <p className="mt-2 text-center text-gray-500">
                Discover timeless wisdom and philosophical insights embedded in Chinese idioms that can be applied to
                modern life.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="w-full py-8 md:py-12 lg:py-16 bg-primary/5">
        <div className="container px-4 md:px-6">
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 items-center">
            <div className="flex flex-col justify-center space-y-4">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">About This Project</h2>
                <p className="text-gray-500 md:text-xl dark:text-gray-400">
                  This open-source Chinese idiom learning project combines traditional wisdom with
                  modern technology. Our mission is to make Chinese idioms accessible and engaging for learners
                  worldwide.
                </p>
              </div>
              <ul className="space-y-2 text-gray-500 dark:text-gray-400">
                <li className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4 text-primary" />
                  <span>Interactive mind maps for visualizing idiom connections</span>
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4 text-primary" />
                  <span>AI-powered detailed analysis of idiom meanings and usage</span>
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4 text-primary" />
                  <span>Intelligent search supporting both Chinese and English queries</span>
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4 text-primary" />
                  <span>Daily featured idioms with cultural context</span>
                </li>
              </ul>
            </div>
            <div className="flex flex-col space-y-4">
              <div className="rounded-lg bg-white p-8 shadow-lg">
                <h3 className="text-xl font-bold">Our Mission</h3>
                <p className="mt-2 text-gray-500">
                  To bridge the gap between traditional Chinese wisdom and modern learning methods, making the rich
                  cultural heritage of Chinese idioms accessible to everyone.
                </p>
              </div>
              <div className="rounded-lg bg-white p-8 shadow-lg">
                <h3 className="text-xl font-bold">Our Approach</h3>
                <p className="mt-2 text-gray-500">
                  We leverage advanced technology, including AI and visual learning tools, to create an immersive and
                  effective learning experience that respects the depth and nuance of Chinese language and culture.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="w-full py-8 md:py-12 lg:py-16 bg-primary text-primary-foreground">
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Start Your Journey Today</h2>
              <p className="max-w-[900px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed text-primary-foreground/80">
                Discover the fascinating world of Chinese idioms and unlock ancient wisdom for modern life.
              </p>
            </div>
            <div className="flex flex-col gap-2 min-[400px]:flex-row">
              <button
                onClick={() => navigate('/register')}
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-white text-primary rounded-md hover:bg-white/90"
              >
                Sign Up Free
                <ChevronRight className="h-4 w-4 ml-1" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-6 md:py-12 border-t">
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center justify-center gap-4">
            <div className="flex items-center gap-4">
              <p className="text-lg font-bold">Chinese Idiom Learning System</p>
              <span className="text-gray-300">|</span>
              <p className="text-sm text-gray-500">Where ancient wisdom meets modern learning</p>
              <span className="text-gray-300">|</span>
              <div className="flex gap-4">
                <a href="/policy" className="text-sm text-gray-500 hover:text-primary">
                  Terms & Privacy
                </a>
                <a href="/support" className="text-sm text-gray-500 hover:text-primary">
                  Contact
                </a>
              </div>
            </div>
            <div className="text-center text-sm text-gray-500">
              © {new Date().getFullYear()} Chinese Idiom Learning System.
              <span className="mx-2">•</span>
              Contact: Open an issue on GitHub
            </div>
          </div>
        </div>
      </footer>

      <VideoModal 
        isOpen={isVideoModalOpen} 
        onClose={() => setIsVideoModalOpen(false)} 
        videoSrc={currentVideo}
      />
    </div>
  );
}

// Features data
const features = [
  {
    name: 'Interactive Mindmaps',
    description: 'Visualize connections between idioms and their meanings through beautiful, interactive mindmaps.',
    icon: (props: any) => (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
      </svg>
    ),
  },
  {
    name: 'AI-Powered Analysis',
    description: 'Get detailed explanations and usage examples generated by our advanced AI system.',
    icon: (props: any) => (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
    ),
  },
  {
    name: 'Cultural Context',
    description: 'Understand the historical and cultural background behind each idiom.',
    icon: (props: any) => (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    ),
  },
]; 