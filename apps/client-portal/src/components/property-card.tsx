import Link from 'next/link';
import { Photo } from '@/components/photo';
import { Price } from '@/components/price';
import { SaveButton } from '@/components/save-button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { pagePath } from '@/lib/addresses';
import { isSold, statusLabel, typeLabel } from '@/lib/labels';
import { facts, type Property } from '@/lib/property';

interface PropertyCardProps {
  property: Property;
  lang: string;
  /** For the first one of a list: its photo is preloaded, not lazy. */
  priority?: boolean;
}

export function PropertyCard({ property, lang, priority }: PropertyCardProps) {
  return (
    <div className="relative">
      <Link href={pagePath(lang, `/property/${property.slug}`)}>
        <Card className="overflow-hidden flex flex-col h-full transition-all hover:shadow-xl hover:-translate-y-1 cursor-pointer group">
          <div className="aspect-video w-full overflow-hidden relative">
            {property.images?.[0] ? (
              <Photo
                src={property.images[0]}
                alt={property.title}
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                priority={priority}
                className="object-cover transition-transform group-hover:scale-110"
              />
            ) : (
              <div className="w-full h-full bg-muted" />
            )}
            {isSold(property) && (
              <div className="absolute top-2 left-2 bg-red-700 text-white px-2 py-1 rounded text-xs font-bold uppercase">
                {statusLabel(property.status, lang)}
              </div>
            )}
            <div className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold uppercase">
              {typeLabel(property.type, lang)}
            </div>
          </div>
          <CardHeader>
            <CardTitle className="line-clamp-1 group-hover:text-primary transition-colors">
              {property.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-grow">
            <CardDescription className="line-clamp-3">
              {property.description}
            </CardDescription>
            <p className="mt-3 text-sm">
              {facts(property, lang)
                .slice(0, 3)
                .map(({ name, value }) => `${name} ${value}`)
                .join(' · ')}
            </p>
          </CardContent>
          <CardFooter className="border-t pt-4 flex justify-between items-center bg-muted/30">
            <Price
              baht={property.price}
              lang={lang}
              className="font-bold text-xl text-primary"
            />
            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              {lang === 'RU'
                ? 'Подробнее'
                : lang === 'TH'
                  ? 'รายละเอียด'
                  : 'Details'}{' '}
              →
            </span>
          </CardFooter>
        </Card>
      </Link>
      {/* Beside the link: a button inside one is not allowed. */}
      <SaveButton
        id={property.id}
        lang={lang}
        className="absolute right-4 top-14"
      />
    </div>
  );
}
