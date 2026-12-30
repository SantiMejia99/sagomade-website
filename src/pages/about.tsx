import AboutTiles from '@/features/about/AboutTiles';

// Not in PageFrame: the tiles need a wider page with slimmer margins, and `about` is their container (about.css).
export default function About() {
  return (
    <main className='about'>
      <AboutTiles />
    </main>
  );
}
