import { PetGender, PetSize, PostStatus, PostType, Prisma } from '@prisma/client';
import { AnnouncementRepository, CreatedAnnouncement } from '../repositories/AnnouncementRepository';
import { CreateAnnouncementInput } from '../schemas/announcement.schema';
import { NotificationService } from './NotificationService';

const SPECIES_COPY: Record<string, string> = {
  DOG: 'cachorro',
  CAT: 'gato',
  BIRD: 'pássaro',
};

function speciesInPortuguese(type: string): string {
  const normalized = type.trim();
  return SPECIES_COPY[normalized.toUpperCase()] ?? normalized.toLowerCase();
}

export class AnnouncementService {
  private repository: AnnouncementRepository;
  private notificationService: NotificationService;

  constructor(
    repository: AnnouncementRepository = new AnnouncementRepository(),
    notificationService: NotificationService = new NotificationService()
  ) {
    this.repository = repository;
    this.notificationService = notificationService;
  }

  async create(userId: string, data: CreateAnnouncementInput): Promise<CreatedAnnouncement> {
    const {
      type,
      pet,
      title,
      content,
      whatsapp,
      instagram,
      contactPreference,
      sharePhonePublicly,
    } = data;

    const species = speciesInPortuguese(pet.type);

    const defaultTitles: Record<PostType, string> = {
      LOST: `${pet.name} desapareceu`,
      FOUND: `Encontrei um ${species}`,
      ADOPTION: `${pet.name} para adoção`,
    };

    const defaultContents: Record<PostType, string> = {
      LOST: `${pet.name} desapareceu na região de ${pet.location}. ${pet.description}`,
      FOUND: `Encontrei um ${species} ${pet.breed.toLowerCase()} na região de ${pet.location}. ${pet.description}`,
      ADOPTION: `${pet.description}. Procura um lar amoroso e responsável.`,
    };

    const shouldSharePhone = sharePhonePublicly !== false;
    const contact: Prisma.UserUpdateInput = {
      ...(whatsapp && shouldSharePhone && { whatsapp }),
      ...(instagram && { instagram }),
      ...(contactPreference && { contactPreference }),
    };

    const result = await this.repository.create({
      userId,
      contact: Object.keys(contact).length ? contact : null,
      pet: {
        name: pet.name,
        type: pet.type,
        breed: pet.breed,
        age: pet.age,
        gender: pet.gender as PetGender,
        size: pet.size as PetSize,
        image: pet.image,
        description: pet.description,
        castrated: pet.castrated,
        vaccinated: pet.vaccinated,
        location: pet.location,
        latitude: pet.latitude,
        longitude: pet.longitude,
        userId,
      },
      post: {
        title: title ?? defaultTitles[type as PostType],
        content: content ?? defaultContents[type as PostType],
        type: type as PostType,
        status: PostStatus.ACTIVE,
        sharePhonePublicly: shouldSharePhone,
        userId,
      },
    });

    await this.notificationService.notifyNearbyUsers(result.id);
    return result;
  }
}
