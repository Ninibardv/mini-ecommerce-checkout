import { Link } from 'react-router';
import { categories } from '../lib/categories';

interface CategoryNavProps {
  activeSlug: string | undefined;
}

export function CategoryNav({ activeSlug }: CategoryNavProps) {
  return (
    <nav aria-labelledby="categories-heading" className="xl:sticky xl:top-36">
      <h2
        id="categories-heading"
        className="mb-2 text-xl font-medium max-xl:sr-only xl:mb-6"
      >
        Categories
      </h2>
      <ul className="flex gap-x-6 overflow-x-auto px-4 sm:px-8 lg:px-12 xl:flex-col xl:overflow-visible xl:px-0">
        <CategoryLink to="/" name="All products" isActive={!activeSlug} />
        {categories.map(({ slug, name }) => (
          <CategoryLink
            key={slug}
            to={`/?category=${slug}`}
            name={name}
            isActive={slug === activeSlug}
          />
        ))}
      </ul>
    </nav>
  );
}

interface CategoryLinkProps {
  to: string;
  name: string;
  isActive: boolean;
}

function CategoryLink({ to, name, isActive }: CategoryLinkProps) {
  return (
    <li className="shrink-0">
      <Link
        to={to}
        aria-current={isActive ? 'page' : undefined}
        className={`flex min-h-12 items-center border-b-2 -outline-offset-2 xl:-mr-px xl:border-r-2 xl:border-b-0 ${
          isActive
            ? 'border-ink font-medium'
            : 'border-transparent text-muted hover:text-ink'
        }`}
      >
        {name}
      </Link>
    </li>
  );
}
