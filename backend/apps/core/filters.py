from django_filters import rest_framework as filters

from .models import JobPosting


class JobPostingFilter(filters.FilterSet):
    # direct fields
    code = filters.CharFilter(field_name="code", lookup_expr="icontains")
    title = filters.CharFilter(field_name="title", lookup_expr="icontains")
    client = filters.NumberFilter(field_name="client_company__id")

    # related candidate fields through CandidateFlow -> Candidate
    candidate_name = filters.CharFilter(method="filter_candidate_name")
    candidate_email = filters.CharFilter(method="filter_candidate_email")
    candidate_phone = filters.CharFilter(method="filter_candidate_phone")

    # related candidate work company and education school
    work_company = filters.CharFilter(method="filter_work_company")
    education_school = filters.CharFilter(method="filter_education_school")

    class Meta:
        model = JobPosting
        fields = ["code", "title", "client"]

    def filter_candidate_name(self, queryset, name, value):
        qs1 = queryset.filter(candidateflow__candidate__first_name__icontains=value)
        qs2 = queryset.filter(candidateflow__candidate__last_name__icontains=value)
        return qs1 | qs2

    def filter_candidate_email(self, queryset, name, value):
        return queryset.filter(
            candidateflow__candidate__email__icontains=value
        )

    def filter_candidate_phone(self, queryset, name, value):
        return queryset.filter(
            candidateflow__candidate__phone__icontains=value
        )

    def filter_work_company(self, queryset, name, value):
        return queryset.filter(
            candidateflow__candidate__works__company__icontains=value
        )

    def filter_education_school(self, queryset, name, value):
        return queryset.filter(
            candidateflow__candidate__educations__school__icontains=value
        )
