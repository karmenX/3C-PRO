package com.threecpro.backend.developer;

import com.threecpro.backend.developer.DeveloperDtos.CreateDeveloperRequest;
import com.threecpro.backend.developer.DeveloperDtos.CreateDeveloperResponse;
import com.threecpro.backend.developer.DeveloperDtos.DeveloperResponse;
import com.threecpro.backend.developer.DeveloperDtos.UpdateDeveloperRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class DeveloperController {

    private final DeveloperService developerService;

    public DeveloperController(DeveloperService developerService) {
        this.developerService = developerService;
    }

    @PostMapping
    public ResponseEntity<CreateDeveloperResponse> createUser(
            @Valid @RequestBody CreateDeveloperRequest request
    ) {
        CreateDeveloperResponse response = developerService.createUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{userId}")
    public DeveloperResponse getUser(@PathVariable Integer userId) {
        return developerService.getUserById(userId);
    }

    @PatchMapping("/{userId}")
    public DeveloperResponse updateUser(
            @PathVariable Integer userId,
            @Valid @RequestBody UpdateDeveloperRequest request
    ) {
        return developerService.updateUser(userId, request);
    }
}
