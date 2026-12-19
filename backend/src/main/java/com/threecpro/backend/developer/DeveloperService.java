package com.threecpro.backend.developer;

import com.threecpro.backend.developer.DeveloperDtos.CreateDeveloperRequest;
import com.threecpro.backend.developer.DeveloperDtos.CreateDeveloperResponse;
import com.threecpro.backend.developer.DeveloperDtos.DeveloperResponse;
import com.threecpro.backend.developer.DeveloperDtos.UpdateDeveloperRequest;
import com.threecpro.backend.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Set;

@Service
public class DeveloperService {

    private static final Set<String> VALID_EXPERTISE_LEVELS = Set.of("novice", "intermediate", "advanced");

    private final DeveloperRepository developerRepository;

    public DeveloperService(DeveloperRepository developerRepository) {
        this.developerRepository = developerRepository;
    }

    @Transactional
    public CreateDeveloperResponse createUser(CreateDeveloperRequest request) {
        String normalizedLevel = normalizeExpertiseLevel(request.userExpertiseLevel());
        Developer developer = new Developer(normalizedLevel, request.extensionVersion());
        Developer saved = developerRepository.save(developer);
        return new CreateDeveloperResponse(saved.getUserId());
    }

    @Transactional(readOnly = true)
    public DeveloperResponse getUserById(Integer userId) {
        return DeveloperResponse.from(findDeveloper(userId));
    }

    @Transactional
    public DeveloperResponse updateUser(Integer userId, UpdateDeveloperRequest request) {
        Developer developer = findDeveloper(userId);
        if (request.userExpertiseLevel() != null) {
            developer.setUserExpertiseLevel(normalizeExpertiseLevel(request.userExpertiseLevel()));
        }
        if (request.extensionVersion() != null) {
            developer.setExtensionVersion(request.extensionVersion());
        }
        return DeveloperResponse.from(developerRepository.save(developer));
    }

    private Developer findDeveloper(Integer userId) {
        return developerRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Developer not found with user_id=" + userId));
    }

    private String normalizeExpertiseLevel(String level) {
        if (level == null) {
            throw new IllegalArgumentException("user_expertise_level must not be null.");
        }
        String normalized = level.trim().toLowerCase(Locale.ROOT);
        if (!VALID_EXPERTISE_LEVELS.contains(normalized)) {
            throw new IllegalArgumentException(
                    "Invalid user_expertise_level: " + level + ". Allowed values: novice, intermediate, advanced."
            );
        }
        return normalized;
    }
}
